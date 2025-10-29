import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertScheduleTemplateSchema,
  insertMasterScheduleSchema,
  insertTaskUpdateSchema,
  insertFileAttachmentSchema,
  insertAreaSequenceSchema,
  insertClientContactSchema,
  insertOperationalStudySchema,
  insertDocumentSchema,
  insertInternalMeetingSchema,
  insertMeetingAgendaSchema,
  insertMeetingNotesSchema,
  insertMeetingFileSchema,
  type User
} from "@shared/schema";
import { getUncachableOutlookClient } from './outlookClient';
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import multer from 'multer';
import { createWorker } from 'tesseract.js';
import PptxGenJS from 'pptxgenjs';
import { 
  handleMicrosoftLogin, 
  handleMicrosoftCallback,
  getCurrentUser,
  handleLogout,
  handleDemoLogin,
  requireAuth as authMiddleware
} from "./auth";
import { setupReplitAuth, isReplitAuthenticated } from "./replitAuth";

// Extend Express Request to include user property
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

// Role-based permission middleware
function requireRole(allowedRoles: string[]) {
  return (req: Request, res: any, next: any) => {
    const user = req.user as User;
    if (!user || !user.role || !allowedRoles.includes(user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

// Engagement membership validation middleware
async function requireEngagementAccess(req: Request, res: any, next: any) {
  try {
    const user = req.user as User;
    const engagementId = req.params.engagementId;
    
    if (!engagementId) {
      return res.status(400).json({ error: 'Engagement ID required' });
    }
    
    // Engagement Managers can access any engagement  
    if (user.role === 'Engagement Manager') {
      return next();
    }
    
    // MPD can access any engagement
    if (user.role === 'MPD') {
      return next();
    }
    
    // Implementation Specialists can only access engagements where they have assigned tasks
    if (user.role === 'Implementation Specialist') {
      const userTasks = await storage.getMasterSchedulesByUser(user.id);
      const hasAccessToEngagement = userTasks.some(task => task.engagementId === engagementId);
      
      if (!hasAccessToEngagement) {
        return res.status(403).json({ error: 'Access denied - no assignment in this engagement' });
      }
    }
    
    next();
  } catch (error) {
    console.error('Engagement access validation error:', error);
    res.status(500).json({ error: 'Failed to validate engagement access' });
  }
}

// This is no longer needed as we use the real authMiddleware from auth.ts
// Mock authentication was causing conflicts with real authentication

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images and PDFs
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only image and PDF files are allowed'));
    }
  }
});

// Configure multer for document uploads with broader file type support
const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB limit for documents
  },
  fileFilter: (req, file, cb) => {
    // Supported file types for documents
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.visio',
      'application/vnd.ms-visio.drawing',
      'text/plain',
      'text/csv',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/gif',
      'image/svg+xml'
    ];
    
    const allowedExtensions = [
      '.pdf', '.xls', '.xlsx', '.doc', '.docx', 
      '.ppt', '.pptx', '.vsd', '.vsdx', '.txt', 
      '.csv', '.png', '.jpg', '.jpeg', '.gif', '.svg'
    ];
    
    const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    
    if (allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type. Allowed types: ${allowedExtensions.join(', ')}`));
    }
  }
});

// OCR processing functions
async function extractTextFromImage(buffer: Buffer): Promise<string> {
  const worker = await createWorker('eng');
  try {
    const { data: { text } } = await worker.recognize(buffer);
    return text;
  } finally {
    await worker.terminate();
  }
}

async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  // Temporarily disabled PDF parsing due to library initialization issues
  // Will re-enable after image OCR is working
  throw new Error('PDF parsing is temporarily disabled. Please use image files (PNG, JPEG) for now.');
}

async function processFileForOCR(file: Express.Multer.File): Promise<string> {
  if (file.mimetype === 'application/pdf') {
    throw new Error('PDF processing is temporarily disabled. Please use image files (PNG, JPEG) for now.');
  } else if (file.mimetype.startsWith('image/')) {
    return await extractTextFromImage(file.buffer);
  } else {
    throw new Error('Unsupported file type. Please use image files (PNG, JPEG).');
  }
}

interface ParsedContact {
  name: string;
  title: string;
  department: string;
  reportsTo?: string;
}

function parseContactsFromText(text: string): ParsedContact[] {
  const contacts: ParsedContact[] = [];
  const lines = text.split('\n').map(line => line.trim()).filter(line => line);
  
  for (const line of lines) {
    // Pattern 1: "Title: Name (Reports to: Manager)"
    const pattern1 = /^(.+?):\s*(.+?)(?:\s*\(Reports to:\s*(.+?)\))?$/;
    const match1 = line.match(pattern1);
    
    if (match1) {
      const [, title, name, reportsTo] = match1;
      contacts.push({
        name: name.trim(),
        title: title.trim(),
        department: "Unknown",
        reportsTo: reportsTo?.trim()
      });
      continue;
    }
    
    // Pattern 2: "Name - Title (Reports to: Manager)"
    const pattern2 = /^(.+?)\s*[-–]\s*(.+?)(?:\s*\(Reports to:\s*(.+?)\))?$/;
    const match2 = line.match(pattern2);
    
    if (match2) {
      const [, name, title, reportsTo] = match2;
      contacts.push({
        name: name.trim(),
        title: title.trim(),
        department: "Unknown",
        reportsTo: reportsTo?.trim()
      });
      continue;
    }
    
    // Pattern 3: Look for common org chart patterns
    const pattern3 = /([A-Z][a-z]+ [A-Z][a-z]+)/g;
    const names = line.match(pattern3);
    if (names && names.length === 1) {
      // Single name found, try to extract title from context
      const titleKeywords = ['manager', 'director', 'vp', 'president', 'ceo', 'cfo', 'cto', 'engineer', 'developer', 'analyst', 'specialist', 'coordinator', 'supervisor', 'lead'];
      const foundTitle = titleKeywords.find(keyword => 
        line.toLowerCase().includes(keyword)
      );
      
      if (foundTitle) {
        contacts.push({
          name: names[0].trim(),
          title: foundTitle.charAt(0).toUpperCase() + foundTitle.slice(1),
          department: "Unknown"
        });
      }
    }
  }
  
  return contacts;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up Replit Auth if available
  await setupReplitAuth(app);
  
  // Authentication endpoints (no auth required)
  app.get('/api/auth/microsoft/login', handleMicrosoftLogin);
  app.get('/api/auth/microsoft/callback', handleMicrosoftCallback);
  app.post('/api/auth/login', handleDemoLogin); // Demo login for development
  app.get('/api/auth/me', getCurrentUser);
  app.post('/api/auth/logout', handleLogout);
  
  // Apply authentication middleware to all other /api routes
  // Skip auth for /api/auth/* routes
  app.use('/api', (req, res, next) => {
    if (req.path.startsWith('/auth/')) {
      return next();
    }
    return authMiddleware(req, res, next);
  });

  // Schedule Templates - READ operations for all roles, WRITE for EM only
  app.get('/api/schedules/templates', authMiddleware, async (req, res) => {
    try {
      const templates = await storage.getScheduleTemplates();
      res.json(templates);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch schedule templates' });
    }
  });

  app.get('/api/schedules/templates/:id', authMiddleware, async (req, res) => {
    try {
      const template = await storage.getScheduleTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      res.json(template);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch schedule template' });
    }
  });

  app.post('/api/schedules/templates', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const validated = insertScheduleTemplateSchema.parse(req.body);
      const template = await storage.createScheduleTemplate(validated);
      res.status(201).json(template);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Invalid template data' });
    }
  });

  // Get template tasks for a specific template
  app.get('/api/schedule-templates/:templateId/tasks', authMiddleware, async (req, res) => {
    try {
      const tasks = await storage.getTemplateTasksByTemplate(req.params.templateId);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch template tasks' });
    }
  });

  // Generate Schedule from Template - EM only
  app.post('/api/schedules/:engagementId/generate', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const { templateId, startDate } = req.body;
      if (!templateId || !startDate) {
        return res.status(400).json({ error: 'templateId and startDate are required' });
      }
      
      const generatedTasks = await storage.generateFromTemplate(
        req.params.engagementId,
        templateId,
        new Date(startDate)
      );
      res.status(201).json(generatedTasks);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to generate schedule' });
    }
  });

  // Master Schedule Tasks - READ for all, WRITE/UPDATE/DELETE for EM only
  app.get('/api/schedules/:engagementId/tasks', authMiddleware, async (req, res) => {
    try {
      const user = req.user as User;
      let tasks;
      
      if (user.role === 'Implementation Specialist') {
        // IS can only see tasks assigned to them
        tasks = await storage.getMasterSchedulesByUser(user.id);
        tasks = tasks.filter(t => t.engagementId === req.params.engagementId);
      } else {
        // EM and MPD can see all tasks for the engagement
        tasks = await storage.getMasterSchedulesByEngagement(req.params.engagementId);
      }
      
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch schedule tasks' });
    }
  });

  app.get('/api/schedules/tasks/:taskId', authMiddleware, async (req, res) => {
    try {
      const task = await storage.getMasterSchedule(req.params.taskId);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      const user = req.user as User;
      // IS can only view tasks assigned to them
      if (user.role === 'Implementation Specialist' && task.assignedUserId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      res.json(task);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch task' });
    }
  });

  app.post('/api/schedules/:engagementId/tasks', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const validated = insertMasterScheduleSchema.parse({
        ...req.body,
        engagementId: req.params.engagementId
      });
      const task = await storage.createMasterSchedule(validated);
      res.status(201).json(task);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Invalid task data' });
    }
  });

  app.patch('/api/schedules/tasks/:taskId', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const task = await storage.updateMasterSchedule(req.params.taskId, req.body);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      res.json(task);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to update task' });
    }
  });

  app.delete('/api/schedules/tasks/:taskId', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const deleted = await storage.deleteMasterSchedule(req.params.taskId);
      if (!deleted) {
        return res.status(404).json({ error: 'Task not found' });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete task' });
    }
  });

  // Bulk delete tasks for an engagement (MUST come before the more general individual delete route)
  app.delete('/api/schedules/:engagementId/tasks/bulk', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const { taskIds } = req.body;
      if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
        return res.status(400).json({ error: 'taskIds array is required' });
      }
      
      const deleted = await storage.bulkDeleteMasterSchedules(taskIds);
      if (!deleted) {
        return res.status(404).json({ error: 'No tasks were deleted' });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to bulk delete tasks' });
    }
  });

  // Delete task by engagement ID and task ID (matches frontend expectation)
  app.delete('/api/schedules/:engagementId/tasks/:taskId', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const deleted = await storage.deleteMasterSchedule(req.params.taskId);
      if (!deleted) {
        return res.status(404).json({ error: 'Task not found' });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete task' });
    }
  });

  // Object Storage Routes - For file uploads in task updates
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const user = req.user as User;
    const userId = user.id;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ 
        method: "PUT",
        url: uploadURL 
      });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // AI Assessment endpoint - stubbed but functional
  app.post('/api/files/assess', authMiddleware, async (req, res) => {
    try {
      const { fileUrl, fileName } = req.body;
      
      // Simulate AI processing delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Generate mock AI assessment based on file type
      const fileExtension = fileName?.split('.').pop()?.toLowerCase();
      let score = Math.floor(Math.random() * 30) + 70; // 70-100
      let summary = "Document contains relevant progress information";
      
      if (fileExtension === 'pdf') {
        score += 5;
        summary = "PDF document with detailed analysis and structured content";
      } else if (['jpg', 'jpeg', 'png'].includes(fileExtension || '')) {
        summary = "Image file uploaded - visual documentation of progress";
      } else if (['doc', 'docx'].includes(fileExtension || '')) {
        summary = "Word document with comprehensive project documentation";
      }
      
      res.json({
        aiScore: score,
        aiSummary: summary,
        extractedText: `Extracted content from ${fileName || 'uploaded file'}`,
        tags: ['progress-update', 'documentation', fileExtension || 'unknown']
      });
    } catch (error) {
      console.error('Error in AI assessment:', error);
      res.status(500).json({ error: 'AI assessment failed' });
    }
  });

  // Task Updates - READ for all, CREATE for IS and EM
  app.get('/api/schedules/tasks/:taskId/updates', authMiddleware, async (req, res) => {
    try {
      const user = req.user as User;
      const task = await storage.getMasterSchedule(req.params.taskId);
      
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      // IS can only view updates for tasks assigned to them
      if (user.role === 'Implementation Specialist' && task.assignedUserId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      const updates = await storage.getTaskUpdatesByTask(req.params.taskId);
      res.json(updates);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch task updates' });
    }
  });

  app.post('/api/schedules/tasks/:taskId/updates', requireRole(['Implementation Specialist', 'Engagement Manager']), async (req, res) => {
    try {
      const user = req.user as User;
      const task = await storage.getMasterSchedule(req.params.taskId);
      
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      // IS can only update tasks assigned to them
      if (user.role === 'Implementation Specialist' && task.assignedUserId !== user.id) {
        return res.status(403).json({ error: 'Access denied - task not assigned to you' });
      }
      
      const validated = insertTaskUpdateSchema.parse({
        ...req.body,
        taskId: req.params.taskId,
        updatedById: user.id
      });
      
      const update = await storage.createTaskUpdate(validated);
      res.status(201).json(update);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Invalid update data' });
    }
  });

  // File Attachments - READ/CREATE based on task access
  app.get('/api/schedules/updates/:updateId/attachments', authMiddleware, async (req, res) => {
    try {
      const user = req.user as User;
      const update = await storage.getTaskUpdate(req.params.updateId);
      
      if (!update) {
        return res.status(404).json({ error: 'Update not found' });
      }
      
      const task = await storage.getMasterSchedule(update.taskId);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      // IS can only view attachments for their own tasks
      if (user.role === 'Implementation Specialist' && task.assignedUserId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      const attachments = await storage.getFileAttachmentsByTaskUpdate(req.params.updateId);
      res.json(attachments);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch attachments' });
    }
  });

  app.post('/api/schedules/updates/:updateId/attachments', requireRole(['Implementation Specialist', 'Engagement Manager']), async (req, res) => {
    try {
      const user = req.user as User;
      const update = await storage.getTaskUpdate(req.params.updateId);
      
      if (!update) {
        return res.status(404).json({ error: 'Update not found' });
      }
      
      const task = await storage.getMasterSchedule(update.taskId);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      // IS can only add attachments to their own task updates
      if (user.role === 'Implementation Specialist' && 
          (task.assignedUserId !== user.id || update.updatedById !== user.id)) {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      const validated = insertFileAttachmentSchema.parse({
        ...req.body,
        taskUpdateId: req.params.updateId
      });
      
      const attachment = await storage.createFileAttachment(validated);
      res.status(201).json(attachment);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Invalid attachment data' });
    }
  });

  // User-specific routes for dashboards
  app.get('/api/users/me/tasks', authMiddleware, async (req, res) => {
    try {
      const user = req.user as User;
      const tasks = await storage.getMasterSchedulesByUser(user.id);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch user tasks' });
    }
  });

  app.get('/api/users/me/updates', authMiddleware, async (req, res) => {
    try {
      const user = req.user as User;
      const updates = await storage.getTaskUpdatesByUser(user.id);
      res.json(updates);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch user updates' });
    }
  });

  // Dashboard Routes
  app.get('/api/dashboard/summary', authMiddleware, async (req, res) => {
    try {
      const engagementId = req.query.engagementId as string | undefined;
      const summary = await storage.getDashboardSummary(engagementId);
      res.json(summary);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch dashboard summary' });
    }
  });

  app.get('/api/dashboard/weekly-tasks', authMiddleware, async (req, res) => {
    try {
      const engagementId = req.query.engagementId as string | undefined;
      const tasks = await storage.getCurrentWeekTasks(engagementId);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch weekly tasks' });
    }
  });

  app.get('/api/dashboard/completed-items', authMiddleware, async (req, res) => {
    try {
      const engagementId = req.query.engagementId as string | undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const items = await storage.getCompletedWorkItems(engagementId, limit);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch completed items' });
    }
  });

  // PowerPoint Generation for Findings
  app.post('/api/findings/generate-powerpoint', authMiddleware, async (req, res) => {
    try {
      const { items, engagementName = "Brooks International Assessment" } = req.body;
      
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'No items selected for PowerPoint generation' });
      }

      // Create new PowerPoint presentation
      const pptx = new PptxGenJS();
      
      // Set metadata
      pptx.author = 'Brooks International';
      pptx.company = 'Brooks International';
      pptx.subject = 'Assessment Findings Report';
      pptx.title = `${engagementName} - Findings Report`;
      
      // Define theme colors (Brooks International brand colors)
      pptx.theme = {
        headFontFace: "Arial",
        bodyFontFace: "Arial"
      };
      
      // Define master slide
      pptx.defineSlideMaster({
        title: 'MASTER_SLIDE',
        background: { color: 'FFFFFF' },
        slideNumber: { x: 0.3, y: '95%', color: '333333', fontSize: 10 },
        objects: [
          {
            rect: {
              x: 0, y: 0, w: '100%', h: 0.75,
              fill: { color: '1A5F7A' } // Primary color from Brooks theme
            }
          },
          {
            text: {
              text: 'Brooks International',
              options: { x: 0.3, y: 0.15, w: 3, h: 0.5, color: 'FFFFFF', fontSize: 14, bold: true }
            }
          }
        ]
      });

      // Add Title Slide
      let slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
      slide.addText(`${engagementName}`, {
        x: 0.5, y: 1.5, w: 9, h: 1,
        fontSize: 36, bold: true, color: '1A5F7A', align: 'center'
      });
      slide.addText('Assessment Findings Report', {
        x: 0.5, y: 2.5, w: 9, h: 0.5,
        fontSize: 24, color: '333333', align: 'center'
      });
      slide.addText(`Generated: ${new Date().toLocaleDateString()}`, {
        x: 0.5, y: 4, w: 9, h: 0.5,
        fontSize: 14, color: '666666', align: 'center'
      });
      
      // Add Executive Summary Slide
      slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
      slide.addText('Executive Summary', {
        x: 0.5, y: 1, w: 9, h: 0.75,
        fontSize: 28, bold: true, color: '1A5F7A'
      });
      
      const summaryPoints = [
        `Total Items Analyzed: ${items.length}`,
        `Assessment Period: ${new Date().toLocaleDateString()}`,
        `Key Areas Covered: Operations, Quality, Process Efficiency`
      ];
      
      slide.addText(summaryPoints.join('\n'), {
        x: 0.5, y: 2, w: 9, h: 3,
        fontSize: 16, color: '333333', bullet: true, lineSpacing: 24
      });

      // Process each selected item
      for (const item of items) {
        try {
          if (item.type === 'Task') {
            // Get task details
            const task = await storage.getMasterSchedule(item.id);
            if (task) {
              slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
              slide.addText(`Task: ${task.taskName}`, {
                x: 0.5, y: 1, w: 9, h: 0.75,
                fontSize: 24, bold: true, color: '1A5F7A'
              });
              
              const taskDetails = [
                `Status: ${task.status}`,
                `Priority: ${task.priority}`,
                `Week: ${task.week || 'Not specified'}`,
                `Completion: ${task.completionPercentage || 0}%`,
                task.description ? `Description: ${task.description}` : ''
              ].filter(Boolean);
              
              slide.addText(taskDetails.join('\n'), {
                x: 0.5, y: 2, w: 9, h: 3,
                fontSize: 14, color: '333333', bullet: true, lineSpacing: 20
              });
              
              // Add task updates if available
              const updates = await storage.getTaskUpdatesByTask(task.id);
              if (updates.length > 0) {
                slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
                slide.addText('Task Progress Updates', {
                  x: 0.5, y: 1, w: 9, h: 0.75,
                  fontSize: 20, bold: true, color: '1A5F7A'
                });
                
                const updateTexts = updates.slice(0, 5).map(u => 
                  `${new Date(u.createdAt).toLocaleDateString()}: ${u.note || 'Update recorded'}`
                );
                
                slide.addText(updateTexts.join('\n'), {
                  x: 0.5, y: 2, w: 9, h: 3,
                  fontSize: 12, color: '333333', bullet: true, lineSpacing: 18
                });
              }
            }
          } else if (item.type === 'Area Sequence') {
            // Get area sequence details
            const areaSeq = await storage.getAreaSequence(item.id);
            if (areaSeq) {
              slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
              slide.addText(`Area Sequence: ${areaSeq.title}`, {
                x: 0.5, y: 1, w: 9, h: 0.75,
                fontSize: 24, bold: true, color: '1A5F7A'
              });
              
              const seqDetails = [
                `Department: ${areaSeq.department}`,
                `Interviewee: ${areaSeq.intervieweeName}`,
                `Title: ${areaSeq.title}`,
                `Date: ${new Date(areaSeq.interviewDate).toLocaleDateString()}`,
                `Duration: ${areaSeq.duration || 'Not specified'} minutes`
              ];
              
              slide.addText(seqDetails.join('\n'), {
                x: 0.5, y: 2, w: 9, h: 2,
                fontSize: 14, color: '333333', bullet: true, lineSpacing: 20
              });
              
              // Add performance gaps if available
              if (areaSeq.performanceGaps && typeof areaSeq.performanceGaps === 'object') {
                slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
                slide.addText('Performance Gaps', {
                  x: 0.5, y: 1, w: 9, h: 0.75,
                  fontSize: 20, bold: true, color: '1A5F7A'
                });
                
                const gaps = Object.entries(areaSeq.performanceGaps as any).slice(0, 5).map(([key, value]) => 
                  `${key}: ${value}`
                );
                
                if (gaps.length > 0) {
                  slide.addText(gaps.join('\n'), {
                    x: 0.5, y: 2, w: 9, h: 3,
                    fontSize: 12, color: '333333', bullet: true, lineSpacing: 18
                  });
                }
              }
              
              // Add overall notes if available
              if (areaSeq.overallNotes) {
                slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
                slide.addText('Overall Notes', {
                  x: 0.5, y: 1, w: 9, h: 0.75,
                  fontSize: 20, bold: true, color: '1A5F7A'
                });
                
                // Truncate notes if too long for a slide
                const notesText = areaSeq.overallNotes.length > 500 
                  ? areaSeq.overallNotes.substring(0, 500) + '...'
                  : areaSeq.overallNotes;
                
                slide.addText(notesText, {
                  x: 0.5, y: 2, w: 9, h: 3,
                  fontSize: 12, color: '333333', lineSpacing: 18
                });
              }
            }
          } else if (item.type === 'Operational Study') {
            // Get operational study details
            const study = await storage.getOperationalStudy(item.id);
            if (study) {
              slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
              slide.addText(`${study.studyType} Study`, {
                x: 0.5, y: 1, w: 9, h: 0.75,
                fontSize: 24, bold: true, color: '1A5F7A'
              });
              
              const studyDetails = [
                `Area: ${study.area}`,
                `Date: ${new Date(study.createdAt).toLocaleDateString()}`,
                `Status: ${study.published ? 'Published' : 'Draft'}`
              ];
              
              slide.addText(studyDetails.join('\n'), {
                x: 0.5, y: 2, w: 9, h: 2,
                fontSize: 14, color: '333333', bullet: true, lineSpacing: 20
              });
              
              // Add study data visualization if available
              if (study.data && Object.keys(study.data).length > 0) {
                slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
                slide.addText(`${study.studyType} - Data Analysis`, {
                  x: 0.5, y: 1, w: 9, h: 0.75,
                  fontSize: 20, bold: true, color: '1A5F7A'
                });
                
                // Create a simple chart if numeric data exists
                const chartData = [];
                const categories = [];
                
                // Extract numeric data for charts
                for (const [key, value] of Object.entries(study.data)) {
                  if (typeof value === 'number') {
                    categories.push(key);
                    chartData.push(value);
                  }
                }
                
                if (chartData.length > 0) {
                  slide.addChart(pptx.ChartType.bar, [
                    {
                      name: study.studyType,
                      labels: categories,
                      values: chartData
                    }
                  ], {
                    x: 1, y: 2, w: 8, h: 3,
                    showLegend: false,
                    showTitle: false,
                    barDir: 'bar',
                    catAxisLabelColor: '333333',
                    catAxisLabelFontSize: 11,
                    valAxisLabelColor: '333333',
                    valAxisLabelFontSize: 11
                  });
                } else {
                  // If no numeric data, show as text
                  const dataText = Object.entries(study.data)
                    .slice(0, 8)
                    .map(([key, value]) => `${key}: ${value}`)
                    .join('\n');
                  
                  slide.addText(dataText, {
                    x: 0.5, y: 2, w: 9, h: 3,
                    fontSize: 12, color: '333333', bullet: true, lineSpacing: 18
                  });
                }
              }
            }
          }
        } catch (itemError) {
          console.error(`Error processing item ${item.id}:`, itemError);
          // Continue with other items even if one fails
        }
      }
      
      // Add Conclusion Slide
      slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
      slide.addText('Conclusions & Next Steps', {
        x: 0.5, y: 1, w: 9, h: 0.75,
        fontSize: 28, bold: true, color: '1A5F7A'
      });
      
      const conclusions = [
        'Assessment findings indicate opportunities for operational improvement',
        'Key areas identified for immediate action',
        'Recommendations prioritized based on impact and feasibility',
        'Implementation roadmap to be developed in next phase'
      ];
      
      slide.addText(conclusions.join('\n'), {
        x: 0.5, y: 2, w: 9, h: 3,
        fontSize: 16, color: '333333', bullet: true, lineSpacing: 24
      });
      
      // Add Thank You Slide
      slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });
      slide.addText('Thank You', {
        x: 0.5, y: 2, w: 9, h: 1,
        fontSize: 48, bold: true, color: '1A5F7A', align: 'center'
      });
      slide.addText('Brooks International\nwww.brooksinternational.com', {
        x: 0.5, y: 3.5, w: 9, h: 1,
        fontSize: 18, color: '666666', align: 'center'
      });
      
      // Generate the PowerPoint file
      const pptxBuffer = await pptx.write({ outputType: 'nodebuffer' });
      
      // Send the file as response
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
      res.setHeader('Content-Disposition', `attachment; filename="Findings_Report_${Date.now()}.pptx"`);
      res.send(Buffer.from(pptxBuffer as ArrayBuffer));
      
    } catch (error) {
      console.error('PowerPoint generation error:', error);
      res.status(500).json({ 
        error: 'Failed to generate PowerPoint presentation',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Area Sequences - READ for all roles, WRITE/UPDATE/DELETE role-based
  app.get('/api/engagements/:engagementId/area-sequences', requireEngagementAccess, async (req, res) => {
    try {
      const areaSequences = await storage.getAreaSequencesByEngagement(req.params.engagementId);
      res.json(areaSequences);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch area sequences' });
    }
  });

  app.get('/api/area-sequences/:id', authMiddleware, async (req, res) => {
    try {
      const user = req.user as User;
      const areaSequence = await storage.getAreaSequence(req.params.id);
      if (!areaSequence) {
        return res.status(404).json({ error: 'Area sequence not found' });
      }
      
      // Verify user has access to this engagement
      if (user.role === 'Implementation Specialist') {
        const userTasks = await storage.getMasterSchedulesByUser(user.id);
        const hasEngagementAccess = userTasks.some(task => task.engagementId === areaSequence.engagementId);
        
        if (!hasEngagementAccess && areaSequence.interviewerId !== user.id) {
          return res.status(403).json({ error: 'Access denied' });
        }
      }
      
      res.json(areaSequence);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch area sequence' });
    }
  });

  app.get('/api/users/:userId/area-sequences', authMiddleware, async (req, res) => {
    try {
      const areaSequences = await storage.getAreaSequencesByInterviewer(req.params.userId);
      res.json(areaSequences);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch area sequences' });
    }
  });

  app.post('/api/engagements/:engagementId/area-sequences', requireRole(['Engagement Manager', 'Implementation Specialist']), async (req, res) => {
    try {
      const validated = insertAreaSequenceSchema.parse({
        ...req.body,
        engagementId: req.params.engagementId
      });
      const areaSequence = await storage.createAreaSequence(validated);
      res.status(201).json(areaSequence);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Invalid area sequence data' });
    }
  });

  app.patch('/api/area-sequences/:id', requireRole(['Engagement Manager', 'Implementation Specialist']), async (req, res) => {
    try {
      const user = req.user as User;
      const existingAreaSequence = await storage.getAreaSequence(req.params.id);
      
      if (!existingAreaSequence) {
        return res.status(404).json({ error: 'Area sequence not found' });
      }
      
      // IS can only update area sequences they created
      if (user.role === 'Implementation Specialist' && existingAreaSequence.interviewerId !== user.id) {
        return res.status(403).json({ error: 'Access denied - can only update your own area sequences' });
      }
      
      // Verify user has access to this engagement
      if (user.role === 'Implementation Specialist') {
        const userTasks = await storage.getMasterSchedulesByUser(user.id);
        const hasEngagementAccess = userTasks.some(task => task.engagementId === existingAreaSequence.engagementId);
        
        if (!hasEngagementAccess) {
          return res.status(403).json({ error: 'Access denied - no assignment in this engagement' });
        }
      }
      
      const areaSequence = await storage.updateAreaSequence(req.params.id, req.body);
      res.json(areaSequence);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to update area sequence' });
    }
  });

  app.delete('/api/area-sequences/:id', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const user = req.user as User;
      const areaSequence = await storage.getAreaSequence(req.params.id);
      
      if (!areaSequence) {
        return res.status(404).json({ error: 'Area sequence not found' });
      }
      
      // Additional validation - EMs should only delete area sequences from engagements they manage
      // For now, allowing any EM to delete, but this could be restricted further based on business rules
      
      const deleted = await storage.deleteAreaSequence(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete area sequence' });
    }
  });

  // Area Sequence File Attachments - For PDF uploads and handwritten notes
  app.get('/api/area-sequences/:areaSequenceId/attachments', authMiddleware, async (req, res) => {
    try {
      const user = req.user as User;
      const areaSequence = await storage.getAreaSequence(req.params.areaSequenceId);
      
      if (!areaSequence) {
        return res.status(404).json({ error: 'Area sequence not found' });
      }
      
      // IS can only view attachments for area sequences they created
      if (user.role === 'Implementation Specialist' && areaSequence.interviewerId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      const attachments = await storage.getFileAttachmentsByAreaSequence(req.params.areaSequenceId);
      res.json(attachments);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch area sequence attachments' });
    }
  });

  app.post('/api/area-sequences/:areaSequenceId/attachments', requireRole(['Implementation Specialist', 'Engagement Manager']), async (req, res) => {
    try {
      const user = req.user as User;
      const areaSequence = await storage.getAreaSequence(req.params.areaSequenceId);
      
      if (!areaSequence) {
        return res.status(404).json({ error: 'Area sequence not found' });
      }
      
      // IS can only add attachments to area sequences they created
      if (user.role === 'Implementation Specialist' && areaSequence.interviewerId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      // Server-side file upload security validation
      const { mimeType, size, originalFilename } = req.body;
      
      // 1. Validate file type - only PDF allowed for area sequences
      const allowedMimeTypes = ['application/pdf'];
      if (!mimeType || !allowedMimeTypes.includes(mimeType.toLowerCase())) {
        return res.status(400).json({ 
          error: 'Invalid file type. Only PDF files are allowed for Area Sequence attachments.' 
        });
      }
      
      // 2. Validate file extension matches MIME type
      const fileExtension = originalFilename?.toLowerCase().split('.').pop();
      if (fileExtension !== 'pdf') {
        return res.status(400).json({ 
          error: 'File extension does not match content type. Only PDF files are allowed.' 
        });
      }
      
      // 3. Validate file size - 10MB limit (10,485,760 bytes)
      const maxFileSize = 10 * 1024 * 1024; // 10MB
      if (!size || size > maxFileSize) {
        return res.status(400).json({ 
          error: `File size exceeds limit. Maximum allowed size is ${maxFileSize / (1024 * 1024)}MB.` 
        });
      }
      
      // 4. Validate filename for security (no path traversal, etc.)
      if (!originalFilename || originalFilename.includes('..') || originalFilename.includes('/') || originalFilename.includes('\\')) {
        return res.status(400).json({ 
          error: 'Invalid filename. Filename contains prohibited characters.' 
        });
      }
      
      const validated = insertFileAttachmentSchema.parse({
        ...req.body,
        areaSequenceId: req.params.areaSequenceId,
        attachmentType: 'area_sequence'
      });
      
      const attachment = await storage.createFileAttachment(validated);
      res.status(201).json(attachment);
    } catch (error: any) {
      console.error('Area sequence attachment creation error:', error);
      res.status(400).json({ error: error.message || 'Invalid attachment data' });
    }
  });

  app.delete('/api/area-sequences/:areaSequenceId/attachments/:attachmentId', requireRole(['Implementation Specialist', 'Engagement Manager']), async (req, res) => {
    try {
      const user = req.user as User;
      const areaSequence = await storage.getAreaSequence(req.params.areaSequenceId);
      
      if (!areaSequence) {
        return res.status(404).json({ error: 'Area sequence not found' });
      }
      
      // IS can only delete attachments from area sequences they created
      if (user.role === 'Implementation Specialist' && areaSequence.interviewerId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      const deleted = await storage.deleteFileAttachment(req.params.attachmentId);
      if (!deleted) {
        return res.status(404).json({ error: 'Attachment not found' });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete attachment' });
    }
  });

  // Client Contacts - READ for all roles, WRITE/UPDATE/DELETE for EM only
  app.get('/api/engagements/:engagementId/client-contacts', authMiddleware, async (req, res) => {
    try {
      const clientContacts = await storage.getClientContactsByEngagement(req.params.engagementId);
      res.json(clientContacts);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch client contacts' });
    }
  });

  app.get('/api/client-contacts/:id', authMiddleware, async (req, res) => {
    try {
      const clientContact = await storage.getClientContact(req.params.id);
      if (!clientContact) {
        return res.status(404).json({ error: 'Client contact not found' });
      }
      res.json(clientContact);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch client contact' });
    }
  });

  app.post('/api/engagements/:engagementId/client-contacts', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const validated = insertClientContactSchema.parse({
        ...req.body,
        engagementId: req.params.engagementId
      });
      const clientContact = await storage.createClientContact(validated);
      res.status(201).json(clientContact);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Invalid client contact data' });
    }
  });

  app.patch('/api/client-contacts/:id', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const clientContact = await storage.updateClientContact(req.params.id, req.body);
      if (!clientContact) {
        return res.status(404).json({ error: 'Client contact not found' });
      }
      res.json(clientContact);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to update client contact' });
    }
  });

  app.delete('/api/client-contacts/:id', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const deleted = await storage.deleteClientContact(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Client contact not found' });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete client contact' });
    }
  });

  // Org Chart Upload and OCR Processing
  app.post('/api/engagements/:engagementId/client-contacts/org-chart-upload', 
    requireRole(['Engagement Manager']), 
    upload.single('orgChart'), 
    async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      console.log(`Processing org chart file: ${req.file.originalname}, size: ${req.file.size}, type: ${req.file.mimetype}`);
      
      // Extract text using OCR
      const extractedText = await processFileForOCR(req.file);
      
      if (!extractedText || extractedText.trim().length === 0) {
        return res.status(400).json({ error: 'No text could be extracted from the file' });
      }

      // Parse contacts from extracted text
      const parsedContacts = parseContactsFromText(extractedText);

      console.log(`Extracted ${extractedText.length} characters, parsed ${parsedContacts.length} contacts`);

      res.json({
        success: true,
        extractedText: extractedText,
        contacts: parsedContacts,
        fileName: req.file.originalname,
        fileSize: req.file.size
      });
    } catch (error: any) {
      console.error('OCR processing error:', error);
      res.status(500).json({ 
        error: 'Failed to process org chart file',
        details: error.message 
      });
    }
  });

  // Bulk contact creation
  app.post('/api/engagements/:engagementId/client-contacts/bulk', 
    requireRole(['Engagement Manager']), 
    async (req, res) => {
    try {
      const { contacts } = req.body;
      
      if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
        return res.status(400).json({ error: 'Contacts array is required' });
      }

      const createdContacts = [];
      const errors = [];

      // Process each contact
      for (let i = 0; i < contacts.length; i++) {
        try {
          const contactData = {
            ...contacts[i],
            engagementId: req.params.engagementId
          };

          const validated = insertClientContactSchema.parse(contactData);
          const createdContact = await storage.createClientContact(validated);
          createdContacts.push(createdContact);
        } catch (error: any) {
          errors.push({
            index: i,
            contact: contacts[i],
            error: error.message || 'Failed to create contact'
          });
        }
      }

      // Return results
      res.status(201).json({
        success: true,
        created: createdContacts.length,
        errors: errors.length,
        contacts: createdContacts,
        errorDetails: errors
      });
    } catch (error: any) {
      console.error('Bulk contact creation error:', error);
      res.status(500).json({ 
        error: 'Failed to create contacts',
        details: error.message 
      });
    }
  });

  // Operational Studies Routes
  app.get('/api/engagements/:engagementId/operational-studies', authMiddleware, async (req, res) => {
    try {
      const operationalStudies = await storage.getOperationalStudiesByEngagement(req.params.engagementId);
      res.json(operationalStudies);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch operational studies' });
    }
  });

  app.get('/api/operational-studies/:id', authMiddleware, async (req, res) => {
    try {
      const study = await storage.getOperationalStudy(req.params.id);
      if (!study) {
        return res.status(404).json({ error: 'Operational study not found' });
      }
      res.json(study);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch operational study' });
    }
  });

  app.post('/api/engagements/:engagementId/operational-studies', requireRole(['Implementation Specialist', 'Engagement Manager']), async (req, res) => {
    try {
      // Ensure all required fields are present with proper defaults
      const studyData = {
        ...req.body,
        engagementId: req.params.engagementId,
        collectedById: (req.user as User).id,
        published: false // Ensure published is set to false initially
      };

      // Validate required fields before schema parsing
      if (!studyData.studyType) {
        return res.status(400).json({ error: 'studyType is required' });
      }
      if (!studyData.area) {
        return res.status(400).json({ error: 'area is required' });
      }
      if (!studyData.date) {
        return res.status(400).json({ error: 'date is required' });
      }
      if (!studyData.data) {
        return res.status(400).json({ error: 'data is required' });
      }

      // Convert date string to Date object if it's a string
      if (typeof studyData.date === 'string') {
        studyData.date = new Date(studyData.date);
      }

      // Convert dataQualityScore to string if it's a number (schema expects string representation of decimal)
      if (typeof studyData.dataQualityScore === 'number') {
        studyData.dataQualityScore = studyData.dataQualityScore.toString();
      }

      const validated = insertOperationalStudySchema.parse(studyData);
      const study = await storage.createOperationalStudy(validated);
      
      // Ensure the response includes all necessary fields
      if (!study || !study.id) {
        console.error('Created study missing ID:', study);
        return res.status(500).json({ error: 'Failed to create study - missing ID' });
      }
      
      res.status(201).json(study);
    } catch (error: any) {
      console.error('Error creating operational study:', error);
      // Enhanced error logging for debugging
      const errorMessage = error.message || 'Invalid operational study data';
      if (error.issues) {
        // Zod validation error
        const validationErrors = error.issues.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', ');
        res.status(400).json({ error: `Validation failed: ${validationErrors}` });
      } else {
        res.status(400).json({ error: errorMessage });
      }
    }
  });

  app.patch('/api/operational-studies/:id', requireRole(['Implementation Specialist', 'Engagement Manager']), async (req, res) => {
    try {
      const study = await storage.updateOperationalStudy(req.params.id, req.body);
      if (!study) {
        return res.status(404).json({ error: 'Operational study not found' });
      }
      res.json(study);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to update operational study' });
    }
  });

  app.delete('/api/operational-studies/:id', requireRole(['Engagement Manager']), async (req, res) => {
    try {
      const deleted = await storage.deleteOperationalStudy(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Operational study not found' });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete operational study' });
    }
  });

  // Study Publishing Routes
  app.post('/api/studies/:id/publish', requireRole(['Implementation Specialist', 'Engagement Manager']), async (req, res) => {
    try {
      const publishedStudy = await storage.publishOperationalStudy(req.params.id);
      if (!publishedStudy) {
        return res.status(404).json({ error: 'Operational study not found' });
      }
      res.json(publishedStudy);
    } catch (error) {
      console.error('Error publishing study:', error);
      res.status(500).json({ error: 'Failed to publish operational study' });
    }
  });

  // Baseline Analysis Routes
  app.get('/api/baseline/:engagementId', authMiddleware, async (req, res) => {
    try {
      const publishedStudies = await storage.listPublishedOperationalStudies(req.params.engagementId);
      
      // Aggregate baseline metrics from published studies
      const baselineAnalysis = {
        engagementId: req.params.engagementId,
        totalPublishedStudies: publishedStudies.length,
        studyTypes: {} as Record<string, number>,
        areaBreakdown: {} as Record<string, number>,
        shiftBreakdown: {} as Record<string, number>,
        averageDataQuality: 0,
        publishedStudies: publishedStudies,
        lastUpdated: new Date(),
        // Computed metrics based on study types
        metrics: {
          scheduleAttainment: [] as any[],
          downtimeAnalysis: [] as any[],
          capacityUtilization: [] as any[],
          overall: {
            avgScheduleAttainment: 0,
            avgDowntimePercent: 0,
            avgCapacityUtilization: 0,
            totalLostProfit: 0
          }
        }
      };

      let totalQualityScore = 0;
      let qualityScoreCount = 0;

      // Aggregate data from published studies
      publishedStudies.forEach(study => {
        // Count study types
        baselineAnalysis.studyTypes[study.studyType] = (baselineAnalysis.studyTypes[study.studyType] || 0) + 1;
        
        // Count areas
        baselineAnalysis.areaBreakdown[study.area] = (baselineAnalysis.areaBreakdown[study.area] || 0) + 1;
        
        // Count shifts
        if (study.shift) {
          baselineAnalysis.shiftBreakdown[study.shift] = (baselineAnalysis.shiftBreakdown[study.shift] || 0) + 1;
        }
        
        // Calculate average data quality
        if (study.dataQualityScore) {
          totalQualityScore += parseFloat(study.dataQualityScore.toString());
          qualityScoreCount++;
        }

        // Process study-specific metrics
        if (study.studyType === 'schedule_attainment' && study.data) {
          const data = study.data as any;
          // Check if data has the new structure with calculations array
          if (data.calculations && Array.isArray(data.calculations)) {
            // Process each calculation row
            data.calculations.forEach((calc: any) => {
              if (calc.schedule_attainment_percent !== undefined && !isNaN(calc.schedule_attainment_percent) && isFinite(calc.schedule_attainment_percent)) {
                baselineAnalysis.metrics.scheduleAttainment.push({
                  area: study.area,
                  shift: study.shift,
                  date: study.date,
                  attainment: Math.min(calc.schedule_attainment_percent, 200), // Cap at 200% to prevent overflow
                  scheduledUnits: calc.scheduled_units || 0,
                  actualUnits: calc.actual_units_produced || 0
                });
              }
            });
          } else if (data.summary && data.summary.averages && data.summary.averages.schedule_attainment_percent !== undefined) {
            // Fallback to summary averages if available
            const avgAttainment = data.summary.averages.schedule_attainment_percent;
            if (!isNaN(avgAttainment) && isFinite(avgAttainment)) {
              baselineAnalysis.metrics.scheduleAttainment.push({
                area: study.area,
                shift: study.shift,
                date: study.date,
                attainment: Math.min(avgAttainment, 200), // Cap at 200% to prevent overflow
                scheduledUnits: data.summary.totals?.scheduled_units || 0,
                actualUnits: data.summary.totals?.actual_units_produced || 0
              });
            }
          }
        }

        if (study.studyType === 'downtime_production' && study.data) {
          const data = study.data as any;
          // Check if data has the new structure with calculations array
          if (data.calculations && Array.isArray(data.calculations)) {
            // Process each calculation row
            data.calculations.forEach((calc: any) => {
              if (calc.downtime_percent !== undefined && !isNaN(calc.downtime_percent) && isFinite(calc.downtime_percent)) {
                const downtimePercent = Math.min(calc.downtime_percent, 100); // Cap at 100%
                const lostProfit = calc.lost_profit || 0;
                
                baselineAnalysis.metrics.downtimeAnalysis.push({
                  area: study.area,
                  shift: study.shift,
                  date: study.date,
                  equipment: calc.equipment || 'Unknown',
                  downtimePercent: downtimePercent,
                  lostProfit: isFinite(lostProfit) ? lostProfit : 0
                });
                
                if (lostProfit && isFinite(lostProfit)) {
                  baselineAnalysis.metrics.overall.totalLostProfit += lostProfit;
                }
              }
            });
          } else if (data.summary && data.summary.averages && data.summary.averages.downtime_percent !== undefined) {
            // Fallback to summary averages if available
            const avgDowntime = data.summary.averages.downtime_percent;
            const totalLostProfit = data.summary.totals?.lost_profit || 0;
            if (!isNaN(avgDowntime) && isFinite(avgDowntime)) {
              baselineAnalysis.metrics.downtimeAnalysis.push({
                area: study.area,
                shift: study.shift,
                date: study.date,
                equipment: 'Average',
                downtimePercent: Math.min(avgDowntime, 100),
                lostProfit: isFinite(totalLostProfit) ? totalLostProfit : 0
              });
              
              if (totalLostProfit && isFinite(totalLostProfit)) {
                baselineAnalysis.metrics.overall.totalLostProfit += totalLostProfit;
              }
            }
          }
        }

        if (study.studyType === 'capacity_utilization' && study.data) {
          const data = study.data as any;
          // Check if data has the new structure with calculations array
          if (data.calculations && Array.isArray(data.calculations)) {
            // Process each calculation row
            data.calculations.forEach((calc: any) => {
              if (calc.utilization_percent !== undefined && !isNaN(calc.utilization_percent) && isFinite(calc.utilization_percent)) {
                baselineAnalysis.metrics.capacityUtilization.push({
                  area: study.area,
                  date: study.date,
                  utilization: Math.min(calc.utilization_percent, 100), // Cap at 100%
                  availableHours: calc.available_hours || 0,
                  requiredHours: calc.required_hours || 0
                });
              }
            });
          } else if (data.summary && data.summary.averages && data.summary.averages.utilization_percent !== undefined) {
            // Fallback to summary averages if available
            const avgUtilization = data.summary.averages.utilization_percent;
            if (!isNaN(avgUtilization) && isFinite(avgUtilization)) {
              baselineAnalysis.metrics.capacityUtilization.push({
                area: study.area,
                date: study.date,
                utilization: Math.min(avgUtilization, 100),
                availableHours: data.summary.totals?.available_hours || 0,
                requiredHours: data.summary.totals?.required_hours || 0
              });
            }
          }
        }
      });

      // Calculate overall averages with safety checks
      if (baselineAnalysis.metrics.scheduleAttainment.length > 0) {
        const sum = baselineAnalysis.metrics.scheduleAttainment.reduce((sum, item) => {
          const value = item.attainment || 0;
          return sum + (isFinite(value) ? value : 0);
        }, 0);
        baselineAnalysis.metrics.overall.avgScheduleAttainment = 
          Math.min(sum / baselineAnalysis.metrics.scheduleAttainment.length, 200);
      }

      if (baselineAnalysis.metrics.downtimeAnalysis.length > 0) {
        const sum = baselineAnalysis.metrics.downtimeAnalysis.reduce((sum, item) => {
          const value = item.downtimePercent || 0;
          return sum + (isFinite(value) ? value : 0);
        }, 0);
        baselineAnalysis.metrics.overall.avgDowntimePercent = 
          Math.min(sum / baselineAnalysis.metrics.downtimeAnalysis.length, 100);
      }

      if (baselineAnalysis.metrics.capacityUtilization.length > 0) {
        const sum = baselineAnalysis.metrics.capacityUtilization.reduce((sum, item) => {
          const value = item.utilization || 0;
          return sum + (isFinite(value) ? value : 0);
        }, 0);
        baselineAnalysis.metrics.overall.avgCapacityUtilization = 
          Math.min(sum / baselineAnalysis.metrics.capacityUtilization.length, 100);
      }

      if (qualityScoreCount > 0) {
        const avg = totalQualityScore / qualityScoreCount;
        baselineAnalysis.averageDataQuality = isFinite(avg) ? avg : 0;
      }

      res.json(baselineAnalysis);
    } catch (error) {
      console.error('Error generating baseline analysis:', error);
      res.status(500).json({ error: 'Failed to generate baseline analysis' });
    }
  });

  // ==================== DOCUMENT MANAGEMENT ENDPOINTS ====================
  
  // 1. POST /api/documents/upload - Handle file uploads
  app.post('/api/documents/upload', documentUpload.single('file'), async (req, res) => {
    try {
      const user = req.user as User;
      
      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      const { engagementId, category, description, tags } = req.body;
      
      if (!engagementId) {
        return res.status(400).json({ error: 'engagementId is required' });
      }

      // Store file in object storage
      const objectStorageService = new ObjectStorageService();
      const uploadUrl = await objectStorageService.getObjectEntityUploadURL();
      
      // Extract file path from the upload URL
      const urlParts = uploadUrl.split('/');
      const objectPath = `/objects/${urlParts.slice(3).join('/')}`;
      
      // Create document record in database
      const documentData = {
        engagementId,
        uploadedById: user.id,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size.toString(),
        fileUrl: objectPath,
        category: category || 'general',
        description: description || '',
        tags: tags ? (Array.isArray(tags) ? tags : [tags]) : [],
        status: 'active' as const,
        version: 1,
        downloadCount: 0
      };

      const validated = insertDocumentSchema.parse(documentData);
      const document = await storage.createDocument(validated);
      
      // Return document details with upload URL for client to upload the actual file
      res.status(201).json({
        document,
        uploadUrl,
        method: 'PUT'
      });
    } catch (error: any) {
      console.error('Document upload error:', error);
      res.status(500).json({ 
        error: 'Failed to upload document',
        details: error.message 
      });
    }
  });

  // 2. GET /api/documents - Retrieve all documents
  app.get('/api/documents', authMiddleware, async (req, res) => {
    try {
      const { engagementId, category, tags } = req.query;
      
      let documents = await storage.getDocuments();
      
      // Filter by engagement if provided
      if (engagementId) {
        documents = documents.filter(doc => doc.engagementId === engagementId);
      }
      
      // Filter by category if provided
      if (category) {
        documents = documents.filter(doc => doc.category === category);
      }
      
      // Filter by tags if provided
      if (tags) {
        const tagArray = Array.isArray(tags) ? tags : [tags];
        documents = documents.filter(doc => 
          doc.tags && tagArray.some(tag => doc.tags?.includes(tag as string))
        );
      }
      
      // Sort by upload date (newest first)
      documents.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      
      res.json(documents);
    } catch (error: any) {
      console.error('Error fetching documents:', error);
      res.status(500).json({ 
        error: 'Failed to fetch documents',
        details: error.message 
      });
    }
  });

  // 3. GET /api/documents/:id/download - Handle file downloads
  app.get('/api/documents/:id/download', authMiddleware, async (req, res) => {
    try {
      const document = await storage.getDocument(req.params.id);
      
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      // Increment download count
      await storage.incrementDocumentDownload(req.params.id);
      
      // Get file from object storage
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(document.storageUrl || document.storageKey);
      
      // Check access permissions
      const user = req.user as User;
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: user.id,
        requestedPermission: ObjectPermission.READ,
      });
      
      if (!canAccess) {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      // Set download headers
      res.setHeader('Content-Type', document.fileType);
      res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
      res.setHeader('Content-Length', document.fileSize);
      
      // Stream the file
      objectStorageService.downloadObject(objectFile, res);
    } catch (error: any) {
      console.error('Document download error:', error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: 'File not found in storage' });
      }
      res.status(500).json({ 
        error: 'Failed to download document',
        details: error.message 
      });
    }
  });

  // 4. DELETE /api/documents/:id - Delete documents
  app.delete('/api/documents/:id', requireRole(['Engagement Manager', 'MPD']), async (req, res) => {
    try {
      const document = await storage.getDocument(req.params.id);
      
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      const user = req.user as User;
      
      // Check authorization: Only the uploader, EM, or MPD can delete
      if (document.uploadedById !== user.id && 
          user.role !== 'Engagement Manager' && 
          user.role !== 'MPD') {
        return res.status(403).json({ error: 'Not authorized to delete this document' });
      }
      
      // Delete from database
      const deleted = await storage.deleteDocument(req.params.id);
      
      if (!deleted) {
        return res.status(500).json({ error: 'Failed to delete document' });
      }
      
      // Note: We're keeping the file in object storage for audit purposes
      // It could be cleaned up later by a separate process if needed
      
      res.status(204).send();
    } catch (error: any) {
      console.error('Document deletion error:', error);
      res.status(500).json({ 
        error: 'Failed to delete document',
        details: error.message 
      });
    }
  });

  // 5. GET /api/area-sequences/completed - Retrieve completed studies and observations
  app.get('/api/area-sequences/completed', authMiddleware, async (req, res) => {
    try {
      const { engagementId } = req.query;
      
      // Get all area sequences
      let areaSequences = await storage.getAreaSequences();
      
      // Get all published operational studies
      let operationalStudies = await storage.listPublishedOperationalStudies(
        engagementId as string | undefined
      );
      
      // Filter area sequences by engagement if provided
      if (engagementId) {
        areaSequences = areaSequences.filter(seq => seq.engagementId === engagementId);
      }
      
      // Filter for completed area sequences only
      const completedAreaSequences = areaSequences.filter(seq => 
        seq.completionStatus === 'completed'
      );
      
      // Combine and format the results
      const combinedResults = [
        ...completedAreaSequences.map(seq => ({
          id: seq.id,
          type: 'area_sequence' as const,
          title: seq.intervieweeName,
          department: seq.department,
          date: seq.interviewDate,
          collectedBy: seq.interviewerId,
          engagementId: seq.engagementId,
          status: 'completed',
          data: {
            duration: seq.duration,
            workflowNotes: seq.workflowNotes,
            tourNotes: seq.tourNotes,
            performanceGaps: seq.performanceGaps,
            overallNotes: seq.overallNotes
          }
        })),
        ...operationalStudies.map(study => ({
          id: study.id,
          type: 'operational_study' as const,
          title: `${study.studyType.replace(/_/g, ' ').toUpperCase()} - ${study.area}`,
          area: study.area,
          date: study.date,
          shift: study.shift,
          collectedBy: study.collectedById,
          engagementId: study.engagementId,
          status: 'published',
          data: study.data
        }))
      ];
      
      // Sort by date (newest first)
      combinedResults.sort((a, b) => {
        const dateA = new Date(a.date || 0).getTime();
        const dateB = new Date(b.date || 0).getTime();
        return dateB - dateA;
      });
      
      // Return summary statistics along with the data
      res.json({
        totalCompleted: combinedResults.length,
        completedAreaSequences: completedAreaSequences.length,
        publishedStudies: operationalStudies.length,
        results: combinedResults,
        summary: {
          byArea: combinedResults.reduce((acc, item) => {
            // Only operational studies have areas, area sequences have departments
            const key = item.type === 'operational_study' ? item.area : item.department;
            if (key) {
              acc[key] = (acc[key] || 0) + 1;
            }
            return acc;
          }, {} as Record<string, number>),
          byType: {
            area_sequences: completedAreaSequences.length,
            operational_studies: operationalStudies.length
          }
        }
      });
    } catch (error: any) {
      console.error('Error fetching completed studies:', error);
      res.status(500).json({ 
        error: 'Failed to fetch completed studies and observations',
        details: error.message 
      });
    }
  });

  // ==================== INTERNAL MEETINGS API ====================
  
  // Get all internal meetings
  app.get('/api/internal-meetings', authMiddleware, async (req, res) => {
    try {
      const meetings = await storage.getInternalMeetings();
      res.json(meetings);
    } catch (error: any) {
      console.error('Error fetching internal meetings:', error);
      res.status(500).json({ error: 'Failed to fetch internal meetings', details: error.message });
    }
  });

  // Get a specific internal meeting
  app.get('/api/internal-meetings/:id', authMiddleware, async (req, res) => {
    try {
      const meeting = await storage.getInternalMeeting(req.params.id);
      if (!meeting) {
        return res.status(404).json({ error: 'Meeting not found' });
      }
      res.json(meeting);
    } catch (error: any) {
      console.error('Error fetching internal meeting:', error);
      res.status(500).json({ error: 'Failed to fetch internal meeting', details: error.message });
    }
  });

  // Create a new internal meeting
  app.post('/api/internal-meetings', requireRole(['Engagement Manager', 'MPD']), async (req, res) => {
    try {
      const user = req.user as User;
      const validation = insertInternalMeetingSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.flatten() });
      }
      const meeting = await storage.createInternalMeeting({
        ...validation.data,
        ownerId: user.id
      });
      res.json(meeting);
    } catch (error: any) {
      console.error('Error creating internal meeting:', error);
      res.status(500).json({ error: 'Failed to create internal meeting', details: error.message });
    }
  });

  // Update an internal meeting
  app.put('/api/internal-meetings/:id', requireRole(['Engagement Manager', 'MPD']), async (req, res) => {
    try {
      const validation = insertInternalMeetingSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.flatten() });
      }
      const updated = await storage.updateInternalMeeting(req.params.id, validation.data);
      if (!updated) {
        return res.status(404).json({ error: 'Meeting not found' });
      }
      res.json(updated);
    } catch (error: any) {
      console.error('Error updating internal meeting:', error);
      res.status(500).json({ error: 'Failed to update internal meeting', details: error.message });
    }
  });

  // Delete an internal meeting
  app.delete('/api/internal-meetings/:id', requireRole(['Engagement Manager', 'MPD']), async (req, res) => {
    try {
      const deleted = await storage.deleteInternalMeeting(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Meeting not found' });
      }
      res.json({ success: true });
    } catch (error: any) {
      console.error('Error deleting internal meeting:', error);
      res.status(500).json({ error: 'Failed to delete internal meeting', details: error.message });
    }
  });

  // Get meeting agendas
  app.get('/api/internal-meetings/:id/agendas', authMiddleware, async (req, res) => {
    try {
      const agendas = await storage.getMeetingAgendasByMeeting(req.params.id);
      res.json(agendas);
    } catch (error: any) {
      console.error('Error fetching meeting agendas:', error);
      res.status(500).json({ error: 'Failed to fetch meeting agendas', details: error.message });
    }
  });

  // Create a meeting agenda
  app.post('/api/internal-meetings/:id/agendas', requireRole(['Engagement Manager', 'MPD', 'Implementation Specialist']), async (req, res) => {
    try {
      const user = req.user as User;
      const validation = insertMeetingAgendaSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.flatten() });
      }
      const agenda = await storage.createMeetingAgenda({
        ...validation.data,
        meetingId: req.params.id,
        createdById: user.id
      });
      res.json(agenda);
    } catch (error: any) {
      console.error('Error creating meeting agenda:', error);
      res.status(500).json({ error: 'Failed to create meeting agenda', details: error.message });
    }
  });

  // Get meeting notes
  app.get('/api/internal-meetings/:id/notes', authMiddleware, async (req, res) => {
    try {
      const notes = await storage.getMeetingNotesByMeeting(req.params.id);
      res.json(notes);
    } catch (error: any) {
      console.error('Error fetching meeting notes:', error);
      res.status(500).json({ error: 'Failed to fetch meeting notes', details: error.message });
    }
  });

  // Create meeting notes
  app.post('/api/internal-meetings/:id/notes', requireRole(['Engagement Manager', 'MPD', 'Implementation Specialist']), async (req, res) => {
    try {
      const user = req.user as User;
      const validation = insertMeetingNotesSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.flatten() });
      }
      const notes = await storage.createMeetingNotes({
        ...validation.data,
        meetingId: req.params.id,
        noteTakerId: user.id
      });
      res.json(notes);
    } catch (error: any) {
      console.error('Error creating meeting notes:', error);
      res.status(500).json({ error: 'Failed to create meeting notes', details: error.message });
    }
  });

  // Get meeting files
  app.get('/api/internal-meetings/:id/files', authMiddleware, async (req, res) => {
    try {
      const files = await storage.getMeetingFilesByMeeting(req.params.id);
      res.json(files);
    } catch (error: any) {
      console.error('Error fetching meeting files:', error);
      res.status(500).json({ error: 'Failed to fetch meeting files', details: error.message });
    }
  });

  // ==================== OUTLOOK INTEGRATION API ====================
  
  // Outlook Calendar API endpoints
  app.get('/api/outlook/calendar/events', authMiddleware, async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      const { start, end } = req.query;
      
      let url = '/me/calendarView';
      const params = new URLSearchParams();
      
      if (start && end) {
        params.append('startDateTime', start as string);
        params.append('endDateTime', end as string);
      } else {
        // Default to current month
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        params.append('startDateTime', startDate.toISOString());
        params.append('endDateTime', endDate.toISOString());
      }
      
      params.append('$orderby', 'start/dateTime');
      params.append('$top', '100');
      
      const response = await client.api(url)
        .query(params.toString())
        .get();
      
      res.json(response.value || []);
    } catch (error: any) {
      console.error('Error fetching calendar events:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch calendar events' });
    }
  });

  app.post('/api/outlook/calendar/events', authMiddleware, requireRole(['Engagement Manager', 'Senior Manager']), async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      const event = req.body;
      
      const response = await client.api('/me/events')
        .post(event);
      
      res.json(response);
    } catch (error: any) {
      console.error('Error creating calendar event:', error);
      res.status(500).json({ error: error.message || 'Failed to create calendar event' });
    }
  });

  app.put('/api/outlook/calendar/events/:id', authMiddleware, requireRole(['Engagement Manager', 'Senior Manager']), async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      const event = req.body;
      
      const response = await client.api(`/me/events/${req.params.id}`)
        .patch(event);
      
      res.json(response);
    } catch (error: any) {
      console.error('Error updating calendar event:', error);
      res.status(500).json({ error: error.message || 'Failed to update calendar event' });
    }
  });

  app.delete('/api/outlook/calendar/events/:id', authMiddleware, requireRole(['Engagement Manager', 'Senior Manager']), async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      
      await client.api(`/me/events/${req.params.id}`)
        .delete();
      
      res.json({ success: true });
    } catch (error: any) {
      console.error('Error deleting calendar event:', error);
      res.status(500).json({ error: error.message || 'Failed to delete calendar event' });
    }
  });

  // Outlook Email API endpoints
  app.get('/api/outlook/mail/messages', authMiddleware, async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      const { folder = 'inbox', filter, top = '50' } = req.query;
      
      let url = folder === 'sent' ? '/me/mailFolders/sentitems/messages' : '/me/mailFolders/inbox/messages';
      
      const params = new URLSearchParams();
      params.append('$orderby', 'receivedDateTime desc');
      params.append('$top', top as string);
      params.append('$select', 'id,subject,bodyPreview,from,toRecipients,receivedDateTime,hasAttachments,isRead,importance');
      
      if (filter) {
        params.append('$filter', filter as string);
      }
      
      const response = await client.api(url)
        .query(params.toString())
        .get();
      
      res.json(response.value || []);
    } catch (error: any) {
      console.error('Error fetching mail messages:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch mail messages' });
    }
  });

  app.get('/api/outlook/mail/messages/:id', authMiddleware, async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      
      const response = await client.api(`/me/messages/${req.params.id}`)
        .get();
      
      res.json(response);
    } catch (error: any) {
      console.error('Error fetching mail message:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch mail message' });
    }
  });

  app.post('/api/outlook/mail/send', authMiddleware, async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      const { message, saveToSentItems = true } = req.body;
      
      await client.api('/me/sendMail')
        .post({
          message,
          saveToSentItems
        });
      
      res.json({ success: true });
    } catch (error: any) {
      console.error('Error sending mail:', error);
      res.status(500).json({ error: error.message || 'Failed to send mail' });
    }
  });

  app.patch('/api/outlook/mail/messages/:id', authMiddleware, async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      const updates = req.body;
      
      const response = await client.api(`/me/messages/${req.params.id}`)
        .patch(updates);
      
      res.json(response);
    } catch (error: any) {
      console.error('Error updating mail message:', error);
      res.status(500).json({ error: error.message || 'Failed to update mail message' });
    }
  });

  app.delete('/api/outlook/mail/messages/:id', authMiddleware, async (req, res) => {
    try {
      const client = await getUncachableOutlookClient();
      
      await client.api(`/me/messages/${req.params.id}`)
        .delete();
      
      res.json({ success: true });
    } catch (error: any) {
      console.error('Error deleting mail message:', error);
      res.status(500).json({ error: error.message || 'Failed to delete mail message' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
