import { 
  type User, type InsertUser,
  type Engagement, type InsertEngagement,
  type MasterSchedule, type InsertMasterSchedule,
  type ScheduleTemplate, type InsertScheduleTemplate,
  type TemplateTask, type InsertTemplateTask,
  type TaskUpdate, type InsertTaskUpdate,
  type FileAttachment, type InsertFileAttachment,
  type AreaSequence, type InsertAreaSequence,
  type ClientContact, type InsertClientContact,
  type OperationalStudy, type InsertOperationalStudy,
  type Document, type InsertDocument,
  type InternalMeeting, type InsertInternalMeeting,
  type MeetingAgenda, type InsertMeetingAgenda,
  type MeetingNotes, type InsertMeetingNotes,
  type MeetingFile, type InsertMeetingFile,
  users, engagements, masterSchedules, scheduleTemplates, templateTasks,
  taskUpdates, fileAttachments, areaSequences, clientContacts, operationalStudies, documents,
  internalMeetings, meetingAgendas, meetingNotes, meetingFiles
} from "@shared/schema";
import { masterScheduleTemplate } from "@shared/templates/masterScheduleTemplate";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;

  // Engagements
  getEngagement(id: string): Promise<Engagement | undefined>;
  getEngagements(): Promise<Engagement[]>;
  createEngagement(engagement: InsertEngagement): Promise<Engagement>;
  updateEngagement(id: string, updates: Partial<InsertEngagement>): Promise<Engagement | undefined>;

  // Schedule Templates
  getScheduleTemplate(id: string): Promise<ScheduleTemplate | undefined>;
  getScheduleTemplates(): Promise<ScheduleTemplate[]>;
  getDefaultScheduleTemplate(): Promise<ScheduleTemplate | undefined>;
  createScheduleTemplate(template: InsertScheduleTemplate): Promise<ScheduleTemplate>;
  updateScheduleTemplate(id: string, updates: Partial<InsertScheduleTemplate>): Promise<ScheduleTemplate | undefined>;
  deleteScheduleTemplate(id: string): Promise<boolean>;

  // Template Tasks
  getTemplateTask(id: string): Promise<TemplateTask | undefined>;
  getTemplateTasksByTemplate(templateId: string): Promise<TemplateTask[]>;
  createTemplateTask(task: InsertTemplateTask): Promise<TemplateTask>;
  updateTemplateTask(id: string, updates: Partial<InsertTemplateTask>): Promise<TemplateTask | undefined>;
  deleteTemplateTask(id: string): Promise<boolean>;

  // Master Schedules (Generated Tasks)
  getMasterSchedule(id: string): Promise<MasterSchedule | undefined>;
  getMasterSchedulesByEngagement(engagementId: string): Promise<MasterSchedule[]>;
  getMasterSchedulesByUser(userId: string): Promise<MasterSchedule[]>;
  createMasterSchedule(schedule: InsertMasterSchedule): Promise<MasterSchedule>;
  updateMasterSchedule(id: string, updates: Partial<InsertMasterSchedule>): Promise<MasterSchedule | undefined>;
  deleteMasterSchedule(id: string): Promise<boolean>;
  bulkDeleteMasterSchedules(taskIds: string[]): Promise<boolean>;
  generateFromTemplate(engagementId: string, templateId: string, startDate: Date): Promise<MasterSchedule[]>;

  // Task Updates
  getTaskUpdate(id: string): Promise<TaskUpdate | undefined>;
  getTaskUpdatesByTask(taskId: string): Promise<TaskUpdate[]>;
  getTaskUpdatesByUser(userId: string): Promise<TaskUpdate[]>;
  createTaskUpdate(update: InsertTaskUpdate): Promise<TaskUpdate>;
  updateTaskUpdate(id: string, updates: Partial<InsertTaskUpdate>): Promise<TaskUpdate | undefined>;
  deleteTaskUpdate(id: string): Promise<boolean>;

  // File Attachments
  getFileAttachment(id: string): Promise<FileAttachment | undefined>;
  getFileAttachmentsByTaskUpdate(taskUpdateId: string): Promise<FileAttachment[]>;
  getFileAttachmentsByAreaSequence(areaSequenceId: string): Promise<FileAttachment[]>;
  createFileAttachment(attachment: InsertFileAttachment): Promise<FileAttachment>;
  updateFileAttachment(id: string, updates: Partial<InsertFileAttachment>): Promise<FileAttachment | undefined>;
  deleteFileAttachment(id: string): Promise<boolean>;

  // Area Sequences
  getAreaSequence(id: string): Promise<AreaSequence | undefined>;
  getAreaSequences(): Promise<AreaSequence[]>;
  getAreaSequencesByEngagement(engagementId: string): Promise<AreaSequence[]>;
  getAreaSequencesByInterviewer(interviewerId: string): Promise<AreaSequence[]>;
  createAreaSequence(areaSequence: InsertAreaSequence): Promise<AreaSequence>;
  updateAreaSequence(id: string, updates: Partial<InsertAreaSequence>): Promise<AreaSequence | undefined>;
  deleteAreaSequence(id: string): Promise<boolean>;

  // Client Contacts
  getClientContact(id: string): Promise<ClientContact | undefined>;
  getClientContacts(): Promise<ClientContact[]>;
  getClientContactsByEngagement(engagementId: string): Promise<ClientContact[]>;
  createClientContact(clientContact: InsertClientContact): Promise<ClientContact>;
  updateClientContact(id: string, updates: Partial<InsertClientContact>): Promise<ClientContact | undefined>;
  deleteClientContact(id: string): Promise<boolean>;

  // Operational Studies
  getOperationalStudy(id: string): Promise<OperationalStudy | undefined>;
  getOperationalStudies(): Promise<OperationalStudy[]>;
  getOperationalStudiesByEngagement(engagementId: string): Promise<OperationalStudy[]>;
  getOperationalStudiesByCollector(collectedById: string): Promise<OperationalStudy[]>;
  createOperationalStudy(study: InsertOperationalStudy): Promise<OperationalStudy>;
  updateOperationalStudy(id: string, updates: Partial<InsertOperationalStudy>): Promise<OperationalStudy | undefined>;
  deleteOperationalStudy(id: string): Promise<boolean>;
  publishOperationalStudy(id: string): Promise<OperationalStudy | undefined>;
  listPublishedOperationalStudies(engagementId?: string): Promise<OperationalStudy[]>;

  // Dashboard Methods
  getDashboardSummary(engagementId?: string): Promise<{
    scheduleAttainment: number;
    percentComplete: number;
    totalTasks: number;
    completedTasks: number;
    overdueCount: number;
  }>;
  getCurrentWeekTasks(engagementId?: string): Promise<any[]>;
  getCompletedWorkItems(engagementId?: string, limit?: number): Promise<any[]>;

  // Document Management
  getDocument(id: string): Promise<Document | undefined>;
  getDocuments(): Promise<Document[]>;
  getDocumentsByEngagement(engagementId: string): Promise<Document[]>;
  getDocumentsByUploader(uploaderId: string): Promise<Document[]>;
  createDocument(document: InsertDocument): Promise<Document>;
  updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  incrementDocumentDownload(id: string): Promise<void>;

  // Internal Meetings
  getInternalMeeting(id: string): Promise<InternalMeeting | undefined>;
  getInternalMeetings(): Promise<InternalMeeting[]>;
  getInternalMeetingsByOwner(ownerId: string): Promise<InternalMeeting[]>;
  createInternalMeeting(meeting: InsertInternalMeeting): Promise<InternalMeeting>;
  updateInternalMeeting(id: string, updates: Partial<InsertInternalMeeting>): Promise<InternalMeeting | undefined>;
  deleteInternalMeeting(id: string): Promise<boolean>;

  // Meeting Agendas
  getMeetingAgenda(id: string): Promise<MeetingAgenda | undefined>;
  getMeetingAgendasByMeeting(meetingId: string): Promise<MeetingAgenda[]>;
  createMeetingAgenda(agenda: InsertMeetingAgenda): Promise<MeetingAgenda>;
  updateMeetingAgenda(id: string, updates: Partial<InsertMeetingAgenda>): Promise<MeetingAgenda | undefined>;
  deleteMeetingAgenda(id: string): Promise<boolean>;

  // Meeting Notes
  getMeetingNotes(id: string): Promise<MeetingNotes | undefined>;
  getMeetingNotesByMeeting(meetingId: string): Promise<MeetingNotes[]>;
  createMeetingNotes(notes: InsertMeetingNotes): Promise<MeetingNotes>;
  updateMeetingNotes(id: string, updates: Partial<InsertMeetingNotes>): Promise<MeetingNotes | undefined>;
  deleteMeetingNotes(id: string): Promise<boolean>;

  // Meeting Files
  getMeetingFile(id: string): Promise<MeetingFile | undefined>;
  getMeetingFilesByMeeting(meetingId: string): Promise<MeetingFile[]>;
  createMeetingFile(file: InsertMeetingFile): Promise<MeetingFile>;
  deleteMeetingFile(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private usersByEmail: Map<string, User>;
  private engagements: Map<string, Engagement>;
  private scheduleTemplates: Map<string, ScheduleTemplate>;
  private templateTasks: Map<string, TemplateTask>;
  private masterSchedules: Map<string, MasterSchedule>;
  private taskUpdates: Map<string, TaskUpdate>;
  private fileAttachments: Map<string, FileAttachment>;
  private areaSequences: Map<string, AreaSequence>;
  private clientContacts: Map<string, ClientContact>;
  private operationalStudies: Map<string, OperationalStudy>;
  private documents: Map<string, Document>;
  private internalMeetings: Map<string, InternalMeeting>;
  private meetingAgendas: Map<string, MeetingAgenda>;
  private meetingNotes: Map<string, MeetingNotes>;
  private meetingFiles: Map<string, MeetingFile>;

  constructor() {
    this.users = new Map();
    this.usersByEmail = new Map();
    this.engagements = new Map();
    this.scheduleTemplates = new Map();
    this.templateTasks = new Map();
    this.masterSchedules = new Map();
    this.taskUpdates = new Map();
    this.fileAttachments = new Map();
    this.areaSequences = new Map();
    this.clientContacts = new Map();
    this.operationalStudies = new Map();
    this.documents = new Map();
    this.internalMeetings = new Map();
    this.meetingAgendas = new Map();
    this.meetingNotes = new Map();
    this.meetingFiles = new Map();

    // Initialize with default data if needed
    this.initializeDefaultData();
  }

  private async initializeDefaultData() {
    // Initialize with Excel-based master schedule template
    const template = masterScheduleTemplate;
    const defaultTemplate: ScheduleTemplate = {
      id: template.id,
      name: template.name,
      version: template.version,
      isDefault: template.isDefault,
      description: "Standard 4-week operational assessment schedule based on Excel template",
      totalDuration: 30, // 4 weeks + pre-work
      phases: template.phases.map((phase, index) => ({
        name: phase.name,
        description: phase.description,
        startOffset: index === 0 ? -14 : index * 7, // First phase starts 2 weeks early, others weekly
        color: this.getPhaseColor(index)
      })),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.scheduleTemplates.set(template.id, defaultTemplate);
    
    // Convert Excel template tasks to storage format
    for (const task of template.tasks) {
      const templateTask: InsertTemplateTask = {
        templateId: template.id,
        phase: task.phase,
        taskName: task.name,
        description: task.artifact ? `${task.name} - Artifact: ${task.artifact}` : task.name,
        roleDefault: this.convertOwnerToRole(task.owner),
        offsetDays: task.offsetDays,
        durationDays: task.durationDays.toString(),
        durationHours: (task.durationDays * 8).toString(), // Assume 8 hour work days
        priority: task.priority,
        dependencies: task.dependencies ? task.dependencies.split(',').map(d => d.trim()).filter(d => d) : [],
        sopReference: task.artifact || undefined,
        templateReference: task.wbs ? `WBS ${task.wbs}${task.wbs2 ? '.' + task.wbs2 : ''}` : undefined,
        deliverables: task.artifact ? [task.artifact] : [],
        week: task.week || undefined,
        isRequired: task.category === "Unique Task"
      };
      
      await this.createTemplateTask(templateTask);
    }
    
    // Create sample engagement for testing with specific ID
    const sampleEngagement: Engagement = {
      id: 'eng-demo-123', // Use the expected ID
      clientName: "Demo Manufacturing Corp",
      facilityLocation: "Detroit, MI",
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      status: "Planning",
      engagementManagerId: "demo-user-id",
      description: "Sample engagement for demonstration purposes",
      industry: "Manufacturing",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.engagements.set(sampleEngagement.id, sampleEngagement);

    // Create sample client contacts for the engagement
    const sampleContacts: ClientContact[] = [
      {
        id: randomUUID(),
        engagementId: sampleEngagement.id,
        name: "Sarah Mitchell",
        title: "Operations Manager",
        department: "Manufacturing",
        email: "sarah.mitchell@democorp.com",
        phone: "(313) 555-0123",
        mobile: "(313) 555-0124",
        roleType: "Department Head",
        isPrimaryContact: true,
        reportsTo: null,
        expertise: ["Process Improvement", "Team Leadership", "Quality Control"],
        notes: "Primary contact for manufacturing operations. Very knowledgeable about current processes.",
        availability: "Monday-Friday 8AM-5PM",
        preferredContactMethod: "Email",
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        engagementId: sampleEngagement.id,
        name: "Mark Rodriguez",
        title: "Line Supervisor",
        department: "Manufacturing",
        email: "mark.rodriguez@democorp.com",
        phone: "(313) 555-0125",
        mobile: null,
        roleType: "Supervisor",
        isPrimaryContact: false,
        reportsTo: null,
        expertise: ["Line Operations", "Safety", "Training"],
        notes: "Responsible for day-to-day line operations on A-shift.",
        availability: "Monday-Friday 6AM-3PM",
        preferredContactMethod: "In Person",
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    sampleContacts.forEach(contact => {
      this.clientContacts.set(contact.id, contact);
    });

    // Create sample area sequences for the engagement
    const sampleAreaSequences: AreaSequence[] = [
      {
        id: randomUUID(),
        engagementId: sampleEngagement.id,
        intervieweeName: "Sarah Mitchell",
        title: "Operations Manager", 
        department: "Manufacturing",
        tenureOrganization: "8 years",
        tenureDepartment: "3 years",
        interviewerId: "demo-user-id",
        interviewDate: new Date(),
        duration: 60,
        workflowNotes: "Current workflow involves manual handoffs between stations with some bottlenecks identified at quality check points. Team members seem engaged but mention frequent machine downtime issues.",
        tourNotes: "Plant layout shows clear flow from receiving through shipping. Some areas appear cluttered with WIP inventory. Safety protocols appear to be followed consistently.",
        workflowInput: "Raw materials from Receiving Department in standardized containers. Weekly production schedules from Planning. Quality specifications from Engineering.",
        workflowOutput: "Finished goods to Packaging Department. Quality reports to QA Manager. Production metrics to Plant Manager.",
        performanceGaps: {
          qualityIssues: "Occasional rework needed due to material inconsistencies",
          efficiencyGaps: "Machine downtime averaging 15% higher than target",
          communicationGaps: "Delays in shift handoff information transfer"
        },
        operatingModelData: {
          processSteps: ["Material Receipt", "Setup", "Production Run", "Quality Check", "Packaging Prep"],
          cycleTime: "45 minutes per batch",
          qualityMetrics: "98.5% first pass yield"
        },
        resourceRequirements: {
          staffing: "2 operators per line, 1 quality technician",
          equipment: "2 production lines, 1 quality station",
          materials: "Raw materials inventory for 3 days production"
        },
        expectationsMatrix: {
          fromUpstream: "Materials on time and to specification",
          toDownstream: "Finished goods meeting quality standards on schedule",
          supportServices: "Maintenance response within 2 hours"
        },
        organizationalData: {
          reportingStructure: "Reports to Plant Manager",
          teamSize: 12,
          directReports: 2
        },
        keyAccountabilities: [
          "Daily production targets achievement",
          "Quality standards compliance", 
          "Team safety and development",
          "Cost control and efficiency"
        ],
        metrics: [
          "Production volume (units/day)",
          "First pass yield (%)",
          "On-time delivery (%)",
          "Safety incidents (count)"
        ],
        completionStatus: "Completed",
        overallNotes: "Sarah is very knowledgeable and provided comprehensive insights. Identified several opportunities for improvement in workflow efficiency and quality processes.",
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: randomUUID(),
        engagementId: sampleEngagement.id,
        intervieweeName: "Mark Rodriguez",
        title: "Line Supervisor",
        department: "Manufacturing",
        tenureOrganization: "5 years",
        tenureDepartment: "5 years",
        interviewerId: "demo-user-id",
        interviewDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
        duration: 45,
        workflowNotes: "",
        tourNotes: "",
        workflowInput: "",
        workflowOutput: "",
        performanceGaps: null,
        operatingModelData: null,
        resourceRequirements: null,
        expectationsMatrix: null,
        organizationalData: null,
        keyAccountabilities: [],
        metrics: [],
        completionStatus: "Scheduled",
        overallNotes: "",
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    sampleAreaSequences.forEach(sequence => {
      this.areaSequences.set(sequence.id, sequence);
    });

    // Create demo user for assignment
    const demoUser: User = {
      id: "demo-user-id",
      username: "demo.user",
      password: "demo123",
      fullName: "Demo User",
      email: "demo@brooksintl.com",
      role: "Implementation Specialist",
      isActive: true,
      isSuperAdmin: false,
      isMicrosoftAuth: false,
      isReplitAuth: false,
      replitId: null,
      microsoftId: null,
      firstName: "Demo",
      lastName: "User",
      profileImageUrl: null,
      lastLoginAt: null,
      passwordChangedAt: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set(demoUser.id, demoUser);

    // CREATE SAMPLE TEST DATA FOR FINDINGS TABLE
    
    // 1. Create Sample Completed Master Schedule Tasks (3-5 tasks)
    const completedTasks: MasterSchedule[] = [
      {
        id: randomUUID(),
        engagementId: 'eng-demo-123',
        templateId: template.id,
        phase: "Initial Assessment",
        taskName: "Conduct Value Stream Mapping Workshop",
        description: "Comprehensive analysis of current state value stream across production lines. Identified 8 key improvement opportunities.",
        assignedUserId: demoUser.id,
        startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        status: "Completed",
        priority: "High",
        dependencies: [],
        completionPercentage: 100,
        notes: "Successfully mapped entire production flow. Identified bottlenecks at quality inspection stations.",
        deliverables: ["Value Stream Map", "Bottleneck Analysis Report"],
        sopReference: "VSM-001",
        templateReference: "WBS 1.2",
        week: 1,
        actualHours: 16,
        assignedRole: "Implementation Specialist",
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      },
      {
        id: randomUUID(),
        engagementId: 'eng-demo-123',
        templateId: template.id,
        phase: "Data Collection",
        taskName: "Analyze Production Metrics and KPIs",
        description: "Deep dive into production performance data including OEE, throughput, and quality metrics.",
        assignedUserId: demoUser.id,
        startDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        status: "Completed",
        priority: "High",
        dependencies: [],
        completionPercentage: 100,
        notes: "OEE currently at 65%. Identified 15% availability losses due to changeovers.",
        deliverables: ["KPI Dashboard", "Performance Analysis Report"],
        sopReference: "METRICS-002",
        templateReference: "WBS 2.1",
        week: 2,
        actualHours: 12,
        assignedRole: "Implementation Specialist",
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
      },
      {
        id: randomUUID(),
        engagementId: 'eng-demo-123',
        templateId: template.id,
        phase: "Analysis",
        taskName: "Develop Cost-Benefit Analysis for Improvements",
        description: "Financial analysis of proposed improvements with ROI calculations and payback periods.",
        assignedUserId: demoUser.id,
        startDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        status: "Completed",
        priority: "Medium",
        dependencies: [],
        completionPercentage: 100,
        notes: "Projected annual savings of $2.3M with 8-month payback period.",
        deliverables: ["Cost-Benefit Analysis", "ROI Projections"],
        sopReference: "FIN-003",
        templateReference: "WBS 3.2",
        week: 3,
        actualHours: 20,
        assignedRole: "Implementation Specialist",
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        id: randomUUID(),
        engagementId: 'eng-demo-123',
        templateId: template.id,
        phase: "Recommendations",
        taskName: "Create Implementation Roadmap",
        description: "Detailed 12-month implementation plan with milestones, resource requirements, and risk mitigation strategies.",
        assignedUserId: demoUser.id,
        startDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        status: "Completed",
        priority: "High",
        dependencies: [],
        completionPercentage: 100,
        notes: "Roadmap approved by executive team. Phase 1 implementation to begin next month.",
        deliverables: ["Implementation Roadmap", "Resource Plan", "Risk Matrix"],
        sopReference: "IMPL-004",
        templateReference: "WBS 4.1",
        week: 4,
        actualHours: 24,
        assignedRole: "Implementation Specialist",
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      }
    ];

    completedTasks.forEach(task => {
      this.masterSchedules.set(task.id, task);
    });

    // 2. Create Sample Completed Area Sequences (mark existing ones as completed and add more details)
    // Update the existing area sequences to be completed
    sampleAreaSequences.forEach(sequence => {
      const completedSequence: AreaSequence = {
        ...sequence,
        completionStatus: "Completed",
        completionPercentage: 100,
        overallNotes: "Comprehensive assessment completed. Key findings documented and action items identified.",
        keyFindings: [
          "Significant opportunity for automation in material handling",
          "Cross-training needed to improve flexibility",
          "Communication gaps between shifts causing delays"
        ],
        recommendations: [
          "Implement automated guided vehicles for material transport",
          "Develop comprehensive cross-training program",
          "Establish standardized shift handoff procedures"
        ],
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      };
      this.areaSequences.set(completedSequence.id, completedSequence);
    });

    // 3. Create Sample Published Operational Studies
    const publishedStudies: OperationalStudy[] = [
      {
        id: randomUUID(),
        engagementId: 'eng-demo-123',
        studyType: "DILO Study",
        department: "Manufacturing",
        area: "Assembly Line A",
        shift: "Day Shift",
        observationDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        observedPersonnel: "John Smith - Assembly Operator",
        collectedById: demoUser.id,
        startTime: "08:00 AM",
        endTime: "04:00 PM",
        totalDurationMinutes: 480,
        observations: {
          valueAdded: 285,
          nonValueAdded: 120,
          necessaryNonValueAdded: 75,
          activities: [
            { time: "08:00", activity: "Setup workstation", category: "Necessary Non-Value Added", duration: 15 },
            { time: "08:15", activity: "Assembly operations", category: "Value Added", duration: 120 },
            { time: "10:15", activity: "Break", category: "Non-Value Added", duration: 15 },
            { time: "10:30", activity: "Assembly operations continued", category: "Value Added", duration: 165 },
            { time: "01:15", activity: "Lunch", category: "Non-Value Added", duration: 30 },
            { time: "01:45", activity: "Material handling and prep", category: "Necessary Non-Value Added", duration: 60 },
            { time: "02:45", activity: "Quality inspections", category: "Necessary Non-Value Added", duration: 45 },
            { time: "03:30", activity: "Cleanup and documentation", category: "Non-Value Added", duration: 30 }
          ]
        },
        metrics: {
          productivity: 59.4,
          efficiency: 75.2,
          utilization: 82.5,
          qualityRate: 98.7
        },
        keyFindings: "Operator spending 25% of time on non-value added activities. Material staging could reduce walking distance by 40%.",
        recommendations: "Implement 5S in work area. Relocate frequently used tools closer to workstation. Consider automated material delivery.",
        dataQualityScore: 95,
        validatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        validatedById: demoUser.id,
        published: true,
        publishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
      },
      {
        id: randomUUID(),
        engagementId: 'eng-demo-123',
        studyType: "SFM Evaluation",
        department: "Warehouse",
        area: "Receiving Dock",
        shift: "Night Shift",
        observationDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        observedPersonnel: "Team Assessment - 5 warehouse associates",
        collectedById: demoUser.id,
        startTime: "10:00 PM",
        endTime: "06:00 AM",
        totalDurationMinutes: 480,
        observations: {
          shopFloorManagement: {
            visualManagement: 3,
            standardWork: 2,
            dailyManagement: 2,
            problemSolving: 3,
            continuousImprovement: 2
          },
          assessment: "Current SFM maturity level at 2.4/5. Visual boards present but not consistently updated. Standard work exists but compliance varies."
        },
        metrics: {
          overallScore: 48,
          visualManagementScore: 60,
          standardWorkScore: 40,
          leadershipEngagement: 55
        },
        keyFindings: "Lack of consistent leader standard work. Visual boards exist but not driving daily decisions. Limited problem-solving structure.",
        recommendations: "Implement tiered accountability meetings. Refresh visual boards with real-time metrics. Develop leader standard work routines.",
        dataQualityScore: 90,
        validatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        validatedById: demoUser.id,
        published: true,
        publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
      },
      {
        id: randomUUID(),
        engagementId: 'eng-demo-123',
        studyType: "PAM Operations",
        department: "Quality Control",
        area: "QC Lab",
        shift: null,
        observationDate: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
        observedPersonnel: "Quality Department - 8 inspectors",
        collectedById: demoUser.id,
        startTime: "07:00 AM",
        endTime: "05:00 PM",
        totalDurationMinutes: 600,
        observations: {
          peopleAndTeamwork: {
            score: 72,
            notes: "Good team collaboration but inconsistent cross-training"
          },
          processExcellence: {
            score: 68,
            notes: "Standard procedures exist but need updating"
          },
          performanceManagement: {
            score: 65,
            notes: "KPIs tracked but not visually displayed"
          },
          plantAndEquipment: {
            score: 78,
            notes: "Equipment well-maintained, calibration current"
          }
        },
        metrics: {
          overallPAMScore: 70.75,
          peopleScore: 72,
          processScore: 68,
          performanceScore: 65,
          plantScore: 78
        },
        keyFindings: "Strong technical capabilities but gaps in visual performance management. Equipment reliability good but layout inefficient.",
        recommendations: "Implement visual performance boards. Redesign lab layout to reduce motion waste. Develop skills matrix for cross-training.",
        dataQualityScore: 92,
        validatedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        validatedById: demoUser.id,
        published: true,
        publishedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000)
      }
    ];

    publishedStudies.forEach(study => {
      this.operationalStudies.set(study.id, study);
    });

    console.log("✅ Sample test data created for FindingsTable:");
    console.log(`   - ${completedTasks.length} completed Master Schedule tasks`);
    console.log(`   - ${sampleAreaSequences.length} completed Area Sequences`);
    console.log(`   - ${publishedStudies.length} published Operational Studies`);
  }

  private getPhaseColor(index: number): string {
    const colors = [
      "#1e40af", // Blue
      "#dc2626", // Red  
      "#059669", // Green
      "#d97706", // Orange
      "#7c3aed", // Purple
      "#db2777", // Pink
      "#0891b2", // Cyan
      "#65a30d", // Lime
      "#dc2626", // Red
      "#1e40af", // Blue
      "#059669", // Green
      "#d97706"  // Orange
    ];
    return colors[index % colors.length];
  }

  private convertOwnerToRole(owner: string): string {
    const roleMapping: { [key: string]: string } = {
      'IS': 'Implementation Specialist',
      'EM': 'Engagement Manager', 
      'MPD': 'MPD',
      'Client': 'Client',
      'Both': 'Implementation Specialist' // Default to IS for mixed roles
    };
    return roleMapping[owner] || 'Implementation Specialist';
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      username: insertUser.username ?? null,
      email: insertUser.email ?? null,
      password: insertUser.password ?? null,
      role: insertUser.role ?? null,
      isActive: insertUser.isActive ?? true,
      isSuperAdmin: insertUser.isSuperAdmin ?? false,
      isMicrosoftAuth: insertUser.isMicrosoftAuth ?? false,
      isReplitAuth: insertUser.isReplitAuth ?? false,
      replitId: insertUser.replitId ?? null,
      microsoftId: insertUser.microsoftId ?? null,
      firstName: insertUser.firstName ?? null,
      lastName: insertUser.lastName ?? null,
      profileImageUrl: insertUser.profileImageUrl ?? null,
      lastLoginAt: null,
      passwordChangedAt: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set(id, user);
    if (user.email) {
      this.usersByEmail.set(user.email, user);
    }
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return this.usersByEmail.get(email) || 
           Array.from(this.users.values()).find(user => user.email === email);
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const existing = this.users.get(id);
    if (!existing) return undefined;
    
    const updated: User = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.users.set(id, updated);
    
    // Update email index if email changed
    if (updates.email && updates.email !== existing.email) {
      if (existing.email) {
        this.usersByEmail.delete(existing.email);
      }
      if (updated.email) {
        this.usersByEmail.set(updated.email, updated);
      }
    } else if (updated.email) {
      this.usersByEmail.set(updated.email, updated);
    }
    
    return updated;
  }

  // Engagements
  async getEngagement(id: string): Promise<Engagement | undefined> {
    return this.engagements.get(id);
  }

  async getEngagements(): Promise<Engagement[]> {
    return Array.from(this.engagements.values());
  }

  async createEngagement(insertEngagement: InsertEngagement): Promise<Engagement> {
    const id = randomUUID();
    const now = new Date();
    const engagement: Engagement = { 
      ...insertEngagement, 
      id,
      description: insertEngagement.description ?? null,
      industry: insertEngagement.industry ?? null,
      engagementManagerId: insertEngagement.engagementManagerId ?? null,
      status: insertEngagement.status || "Planning",
      createdAt: now,
      updatedAt: now
    };
    this.engagements.set(id, engagement);
    return engagement;
  }

  async updateEngagement(id: string, updates: Partial<InsertEngagement>): Promise<Engagement | undefined> {
    const existing = this.engagements.get(id);
    if (!existing) return undefined;
    
    const updated: Engagement = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.engagements.set(id, updated);
    return updated;
  }

  // Schedule Templates
  async getScheduleTemplate(id: string): Promise<ScheduleTemplate | undefined> {
    return this.scheduleTemplates.get(id);
  }

  async getScheduleTemplates(): Promise<ScheduleTemplate[]> {
    return Array.from(this.scheduleTemplates.values());
  }

  async getDefaultScheduleTemplate(): Promise<ScheduleTemplate | undefined> {
    return Array.from(this.scheduleTemplates.values()).find(t => t.isDefault);
  }

  async createScheduleTemplate(insertTemplate: InsertScheduleTemplate): Promise<ScheduleTemplate> {
    const id = randomUUID();
    const now = new Date();
    const template: ScheduleTemplate = { 
      ...insertTemplate, 
      id,
      version: insertTemplate.version || "1.0",
      description: insertTemplate.description ?? null,
      totalDuration: insertTemplate.totalDuration ?? null,
      isDefault: insertTemplate.isDefault ?? null,
      createdAt: now,
      updatedAt: now
    };
    this.scheduleTemplates.set(id, template);
    return template;
  }

  async updateScheduleTemplate(id: string, updates: Partial<InsertScheduleTemplate>): Promise<ScheduleTemplate | undefined> {
    const existing = this.scheduleTemplates.get(id);
    if (!existing) return undefined;
    
    const updated: ScheduleTemplate = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.scheduleTemplates.set(id, updated);
    return updated;
  }

  async deleteScheduleTemplate(id: string): Promise<boolean> {
    return this.scheduleTemplates.delete(id);
  }

  // Template Tasks
  async getTemplateTask(id: string): Promise<TemplateTask | undefined> {
    return this.templateTasks.get(id);
  }

  async getTemplateTasksByTemplate(templateId: string): Promise<TemplateTask[]> {
    return Array.from(this.templateTasks.values()).filter(t => t.templateId === templateId);
  }

  async createTemplateTask(insertTask: InsertTemplateTask): Promise<TemplateTask> {
    const id = randomUUID();
    const task: TemplateTask = { 
      ...insertTask, 
      id,
      description: insertTask.description ?? null,
      priority: insertTask.priority || "Medium",
      durationHours: insertTask.durationHours ?? null,
      dependencies: insertTask.dependencies ?? null,
      sopReference: insertTask.sopReference ?? null,
      templateReference: insertTask.templateReference ?? null,
      deliverables: insertTask.deliverables ?? null,
      week: insertTask.week ?? null,
      isRequired: insertTask.isRequired ?? null,
      createdAt: new Date()
    };
    this.templateTasks.set(id, task);
    return task;
  }

  async updateTemplateTask(id: string, updates: Partial<InsertTemplateTask>): Promise<TemplateTask | undefined> {
    const existing = this.templateTasks.get(id);
    if (!existing) return undefined;
    
    const updated: TemplateTask = { ...existing, ...updates };
    this.templateTasks.set(id, updated);
    return updated;
  }

  async deleteTemplateTask(id: string): Promise<boolean> {
    return this.templateTasks.delete(id);
  }

  // Master Schedules (Generated Tasks)
  async getMasterSchedule(id: string): Promise<MasterSchedule | undefined> {
    return this.masterSchedules.get(id);
  }

  async getMasterSchedulesByEngagement(engagementId: string): Promise<MasterSchedule[]> {
    return Array.from(this.masterSchedules.values()).filter(s => s.engagementId === engagementId);
  }

  async getMasterSchedulesByUser(userId: string): Promise<MasterSchedule[]> {
    return Array.from(this.masterSchedules.values()).filter(s => s.assignedUserId === userId);
  }

  async createMasterSchedule(insertSchedule: InsertMasterSchedule): Promise<MasterSchedule> {
    const id = randomUUID();
    const schedule: MasterSchedule = { 
      ...insertSchedule, 
      id,
      description: insertSchedule.description ?? null,
      status: insertSchedule.status || "Pending",
      priority: insertSchedule.priority || "Medium",
      assignedUserId: insertSchedule.assignedUserId ?? null,
      dependencies: insertSchedule.dependencies ?? null,
      completionPercentage: insertSchedule.completionPercentage ?? null,
      week: insertSchedule.week ?? null,
      createdAt: new Date()
    };
    this.masterSchedules.set(id, schedule);
    return schedule;
  }

  async updateMasterSchedule(id: string, updates: Partial<InsertMasterSchedule>): Promise<MasterSchedule | undefined> {
    const existing = this.masterSchedules.get(id);
    if (!existing) return undefined;
    
    const updated: MasterSchedule = { ...existing, ...updates };
    this.masterSchedules.set(id, updated);
    return updated;
  }

  async deleteMasterSchedule(id: string): Promise<boolean> {
    return this.masterSchedules.delete(id);
  }

  async bulkDeleteMasterSchedules(taskIds: string[]): Promise<boolean> {
    let deletedCount = 0;
    for (const taskId of taskIds) {
      if (this.masterSchedules.delete(taskId)) {
        deletedCount++;
      }
    }
    return deletedCount > 0;
  }

  async generateFromTemplate(engagementId: string, templateId: string, startDate: Date): Promise<MasterSchedule[]> {
    // Get the engagement and template
    const engagement = await this.getEngagement(engagementId);
    const template = await this.getScheduleTemplate(templateId);
    const templateTasks = await this.getTemplateTasksByTemplate(templateId);
    
    if (!engagement || !template || !templateTasks.length) {
      throw new Error('Invalid engagement, template, or template tasks');
    }

    const generatedSchedules: MasterSchedule[] = [];
    
    // Generate master schedule entries from template tasks
    for (const templateTask of templateTasks) {
      const taskStartDate = new Date(startDate);
      taskStartDate.setDate(taskStartDate.getDate() + templateTask.offsetDays);
      
      const taskEndDate = new Date(taskStartDate);
      taskEndDate.setDate(taskEndDate.getDate() + Math.ceil(Number(templateTask.durationDays)));

      const insertSchedule: InsertMasterSchedule = {
        engagementId,
        taskName: templateTask.taskName,
        description: templateTask.description || undefined,
        startDate: taskStartDate,
        endDate: taskEndDate,
        assignedUserId: undefined, // Will be assigned by EM later
        status: 'Pending',
        dependencies: templateTask.dependencies || [],
        priority: templateTask.priority,
        completionPercentage: 0,
        week: templateTask.week || undefined
      };

      const masterSchedule = await this.createMasterSchedule(insertSchedule);
      generatedSchedules.push(masterSchedule);
    }

    return generatedSchedules;
  }

  // Task Updates
  async getTaskUpdate(id: string): Promise<TaskUpdate | undefined> {
    return this.taskUpdates.get(id);
  }

  async getTaskUpdatesByTask(taskId: string): Promise<TaskUpdate[]> {
    return Array.from(this.taskUpdates.values())
      .filter(u => u.taskId === taskId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getTaskUpdatesByUser(userId: string): Promise<TaskUpdate[]> {
    return Array.from(this.taskUpdates.values())
      .filter(u => u.updatedById === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createTaskUpdate(insertUpdate: InsertTaskUpdate): Promise<TaskUpdate> {
    const id = randomUUID();
    const update: TaskUpdate = { 
      ...insertUpdate, 
      id,
      statusDelta: insertUpdate.statusDelta ?? null,
      completionDelta: insertUpdate.completionDelta ?? null,
      hoursWorked: insertUpdate.hoursWorked ?? null,
      blockers: insertUpdate.blockers ?? null,
      nextSteps: insertUpdate.nextSteps ?? null,
      qualityScore: insertUpdate.qualityScore ?? null,
      createdAt: new Date()
    };
    this.taskUpdates.set(id, update);

    // Update the master schedule task based on the update
    if (insertUpdate.statusDelta) {
      await this.updateMasterSchedule(insertUpdate.taskId, {
        status: insertUpdate.statusDelta as any
      });
    }
    
    if (insertUpdate.completionDelta !== null && insertUpdate.completionDelta !== undefined) {
      const task = await this.getMasterSchedule(insertUpdate.taskId);
      if (task) {
        const newCompletion = (task.completionPercentage || 0) + insertUpdate.completionDelta;
        await this.updateMasterSchedule(insertUpdate.taskId, {
          completionPercentage: Math.max(0, Math.min(100, newCompletion))
        });
      }
    }

    return update;
  }

  async updateTaskUpdate(id: string, updates: Partial<InsertTaskUpdate>): Promise<TaskUpdate | undefined> {
    const existing = this.taskUpdates.get(id);
    if (!existing) return undefined;
    
    const updated: TaskUpdate = { ...existing, ...updates };
    this.taskUpdates.set(id, updated);
    return updated;
  }

  async deleteTaskUpdate(id: string): Promise<boolean> {
    return this.taskUpdates.delete(id);
  }

  // File Attachments
  async getFileAttachment(id: string): Promise<FileAttachment | undefined> {
    return this.fileAttachments.get(id);
  }

  async getFileAttachmentsByTaskUpdate(taskUpdateId: string): Promise<FileAttachment[]> {
    return Array.from(this.fileAttachments.values())
      .filter(f => f.taskUpdateId === taskUpdateId);
  }

  async getFileAttachmentsByAreaSequence(areaSequenceId: string): Promise<FileAttachment[]> {
    return Array.from(this.fileAttachments.values())
      .filter(f => f.areaSequenceId === areaSequenceId);
  }

  async createFileAttachment(insertAttachment: InsertFileAttachment): Promise<FileAttachment> {
    const id = randomUUID();
    const attachment: FileAttachment = { 
      ...insertAttachment, 
      id,
      taskUpdateId: insertAttachment.taskUpdateId ?? null,
      areaSequenceId: insertAttachment.areaSequenceId ?? null,
      attachmentType: insertAttachment.attachmentType || "unknown",
      storageUrl: insertAttachment.storageUrl ?? null,
      aiScore: insertAttachment.aiScore ?? null,
      aiSummary: insertAttachment.aiSummary ?? null,
      extractedText: insertAttachment.extractedText ?? null,
      tags: insertAttachment.tags ?? null,
      isValidated: insertAttachment.isValidated ?? false,
      validatedById: insertAttachment.validatedById ?? null,
      validatedAt: insertAttachment.validatedAt ?? null,
      createdAt: new Date()
    };
    this.fileAttachments.set(id, attachment);
    return attachment;
  }

  async updateFileAttachment(id: string, updates: Partial<InsertFileAttachment>): Promise<FileAttachment | undefined> {
    const existing = this.fileAttachments.get(id);
    if (!existing) return undefined;
    
    const updated: FileAttachment = { ...existing, ...updates };
    this.fileAttachments.set(id, updated);
    return updated;
  }

  async deleteFileAttachment(id: string): Promise<boolean> {
    return this.fileAttachments.delete(id);
  }

  // Area Sequences
  async getAreaSequence(id: string): Promise<AreaSequence | undefined> {
    return this.areaSequences.get(id);
  }

  async getAreaSequences(): Promise<AreaSequence[]> {
    return Array.from(this.areaSequences.values());
  }

  async getAreaSequencesByEngagement(engagementId: string): Promise<AreaSequence[]> {
    return Array.from(this.areaSequences.values()).filter(seq => seq.engagementId === engagementId);
  }

  async getAreaSequencesByInterviewer(interviewerId: string): Promise<AreaSequence[]> {
    return Array.from(this.areaSequences.values()).filter(seq => seq.interviewerId === interviewerId);
  }

  async createAreaSequence(insertAreaSequence: InsertAreaSequence): Promise<AreaSequence> {
    const id = randomUUID();
    const now = new Date();
    const areaSequence: AreaSequence = { 
      ...insertAreaSequence, 
      id,
      tenureOrganization: insertAreaSequence.tenureOrganization ?? null,
      tenureDepartment: insertAreaSequence.tenureDepartment ?? null,
      duration: insertAreaSequence.duration ?? null,
      workflowNotes: insertAreaSequence.workflowNotes ?? null,
      tourNotes: insertAreaSequence.tourNotes ?? null,
      workflowInput: insertAreaSequence.workflowInput ?? null,
      workflowOutput: insertAreaSequence.workflowOutput ?? null,
      performanceGaps: insertAreaSequence.performanceGaps ?? null,
      operatingModelData: insertAreaSequence.operatingModelData ?? null,
      resourceRequirements: insertAreaSequence.resourceRequirements ?? null,
      expectationsMatrix: insertAreaSequence.expectationsMatrix ?? null,
      organizationalData: insertAreaSequence.organizationalData ?? null,
      keyAccountabilities: insertAreaSequence.keyAccountabilities ?? null,
      metrics: insertAreaSequence.metrics ?? null,
      completionStatus: insertAreaSequence.completionStatus ?? "Scheduled",
      overallNotes: insertAreaSequence.overallNotes ?? null,
      createdAt: now,
      updatedAt: now
    };
    this.areaSequences.set(id, areaSequence);
    return areaSequence;
  }

  async updateAreaSequence(id: string, updates: Partial<InsertAreaSequence>): Promise<AreaSequence | undefined> {
    const existing = this.areaSequences.get(id);
    if (!existing) return undefined;
    
    const updated: AreaSequence = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.areaSequences.set(id, updated);
    return updated;
  }

  async deleteAreaSequence(id: string): Promise<boolean> {
    return this.areaSequences.delete(id);
  }

  // Client Contacts
  async getClientContact(id: string): Promise<ClientContact | undefined> {
    return this.clientContacts.get(id);
  }

  async getClientContacts(): Promise<ClientContact[]> {
    return Array.from(this.clientContacts.values());
  }

  async getClientContactsByEngagement(engagementId: string): Promise<ClientContact[]> {
    return Array.from(this.clientContacts.values()).filter(contact => contact.engagementId === engagementId);
  }

  async createClientContact(insertClientContact: InsertClientContact): Promise<ClientContact> {
    const id = randomUUID();
    const now = new Date();
    const clientContact: ClientContact = { 
      ...insertClientContact, 
      id,
      email: insertClientContact.email || null,
      phone: insertClientContact.phone || null,
      mobile: insertClientContact.mobile || null,
      reportsTo: insertClientContact.reportsTo || null,
      isPrimaryContact: insertClientContact.isPrimaryContact || false,
      expertise: insertClientContact.expertise || null,
      notes: insertClientContact.notes || null,
      availability: insertClientContact.availability || null,
      preferredContactMethod: insertClientContact.preferredContactMethod || null,
      createdAt: now,
      updatedAt: now
    };
    this.clientContacts.set(id, clientContact);
    return clientContact;
  }

  async updateClientContact(id: string, updates: Partial<InsertClientContact>): Promise<ClientContact | undefined> {
    const existing = this.clientContacts.get(id);
    if (!existing) return undefined;
    
    const updated: ClientContact = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.clientContacts.set(id, updated);
    return updated;
  }

  async deleteClientContact(id: string): Promise<boolean> {
    return this.clientContacts.delete(id);
  }

  // Operational Studies Implementation
  async getOperationalStudy(id: string): Promise<OperationalStudy | undefined> {
    return this.operationalStudies.get(id);
  }

  async getOperationalStudies(): Promise<OperationalStudy[]> {
    return Array.from(this.operationalStudies.values());
  }

  async getOperationalStudiesByEngagement(engagementId: string): Promise<OperationalStudy[]> {
    return Array.from(this.operationalStudies.values()).filter(study => study.engagementId === engagementId);
  }

  async getOperationalStudiesByCollector(collectedById: string): Promise<OperationalStudy[]> {
    return Array.from(this.operationalStudies.values()).filter(study => study.collectedById === collectedById);
  }

  async createOperationalStudy(study: InsertOperationalStudy): Promise<OperationalStudy> {
    const newStudy: OperationalStudy = {
      id: randomUUID(),
      ...study,
      shift: study.shift ?? null,
      metrics: study.metrics ?? null,
      dataQualityScore: study.dataQualityScore ?? null,
      validatedAt: study.validatedAt ?? null,
      validatedById: study.validatedById ?? null,
      published: study.published ?? false,
      publishedAt: study.publishedAt ?? null,
      createdAt: new Date()
    };
    this.operationalStudies.set(newStudy.id, newStudy);
    return newStudy;
  }

  async updateOperationalStudy(id: string, updates: Partial<InsertOperationalStudy>): Promise<OperationalStudy | undefined> {
    const study = this.operationalStudies.get(id);
    if (!study) return undefined;

    const updatedStudy: OperationalStudy = {
      ...study,
      ...updates
    };
    this.operationalStudies.set(id, updatedStudy);
    return updatedStudy;
  }

  async deleteOperationalStudy(id: string): Promise<boolean> {
    return this.operationalStudies.delete(id);
  }

  async publishOperationalStudy(id: string): Promise<OperationalStudy | undefined> {
    const study = this.operationalStudies.get(id);
    if (!study) return undefined;

    const publishedStudy: OperationalStudy = {
      ...study,
      published: true,
      publishedAt: new Date()
    };
    this.operationalStudies.set(id, publishedStudy);
    return publishedStudy;
  }

  async listPublishedOperationalStudies(engagementId?: string): Promise<OperationalStudy[]> {
    const allStudies = Array.from(this.operationalStudies.values());
    let publishedStudies = allStudies.filter(study => study.published === true);
    
    if (engagementId) {
      publishedStudies = publishedStudies.filter(study => study.engagementId === engagementId);
    }
    
    return publishedStudies.sort((a, b) => {
      // Sort by publishedAt date, most recent first
      const aDate = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const bDate = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return bDate - aDate;
    });
  }

  // Dashboard Methods
  async getDashboardSummary(engagementId?: string): Promise<{
    scheduleAttainment: number;
    percentComplete: number;
    totalTasks: number;
    completedTasks: number;
    overdueCount: number;
  }> {
    let tasks = Array.from(this.masterSchedules.values());
    
    if (engagementId) {
      tasks = tasks.filter(task => task.engagementId === engagementId);
    }

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.status === 'Completed').length;
    const now = new Date();
    const overdueCount = tasks.filter(task => 
      task.status !== 'Completed' && 
      new Date(task.endDate) < now
    ).length;

    // Calculate schedule attainment (tasks completed on time)
    const completedOnTime = tasks.filter(task => 
      task.status === 'Completed' && 
      task.endDate && 
      new Date(task.endDate) >= now
    ).length;
    const scheduleAttainment = totalTasks > 0 
      ? Math.round((completedOnTime / totalTasks) * 100) 
      : 0;

    const percentComplete = totalTasks > 0 
      ? Math.round((completedTasks / totalTasks) * 100) 
      : 0;

    return {
      scheduleAttainment,
      percentComplete,
      totalTasks,
      completedTasks,
      overdueCount
    };
  }

  async getCurrentWeekTasks(engagementId?: string): Promise<any[]> {
    const startOfWeek = (date: Date) => {
      const d = new Date(date);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
      return new Date(d.setDate(diff));
    };

    const endOfWeek = (date: Date) => {
      const d = new Date(startOfWeek(date));
      d.setDate(d.getDate() + 6);
      return d;
    };

    const now = new Date();
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);

    let tasks = Array.from(this.masterSchedules.values());
    
    if (engagementId) {
      tasks = tasks.filter(task => task.engagementId === engagementId);
    }

    // Filter tasks scheduled for current week
    const weekTasks = tasks.filter(task => {
      const taskDate = new Date(task.endDate);
      return taskDate >= weekStart && taskDate <= weekEnd;
    });

    // Enrich with user information
    return weekTasks.map(task => ({
      ...task,
      assignedUser: task.assignedUserId ? this.users.get(task.assignedUserId) : null
    }));
  }

  async getCompletedWorkItems(engagementId?: string, limit: number = 50): Promise<any[]> {
    const completedItems: any[] = [];

    // Get completed tasks
    let tasks = Array.from(this.masterSchedules.values())
      .filter(task => task.status === 'Completed');
    
    if (engagementId) {
      tasks = tasks.filter(task => task.engagementId === engagementId);
    }

    tasks.forEach(task => {
      completedItems.push({
        id: task.id,
        type: 'Task',
        title: task.taskName,
        area: null,
        department: null,
        completedBy: task.assignedUserId ? this.users.get(task.assignedUserId) : null,
        completedAt: task.createdAt,
        status: task.status
      });
    });

    // Get completed area sequences
    let areaSequences = Array.from(this.areaSequences.values())
      .filter(seq => seq.completionStatus === 'Completed');
    
    if (engagementId) {
      areaSequences = areaSequences.filter(seq => seq.engagementId === engagementId);
    }

    areaSequences.forEach(seq => {
      completedItems.push({
        id: seq.id,
        type: 'Area Sequence',
        title: `${seq.intervieweeName} - ${seq.title}`,
        area: null,
        department: seq.department,
        completedBy: seq.interviewerId ? this.users.get(seq.interviewerId) : null,
        completedAt: seq.updatedAt || seq.interviewDate,
        status: seq.completionStatus
      });
    });

    // Get published operational studies
    let studies = Array.from(this.operationalStudies.values())
      .filter(study => study.published === true);
    
    if (engagementId) {
      studies = studies.filter(study => study.engagementId === engagementId);
    }

    studies.forEach(study => {
      completedItems.push({
        id: study.id,
        type: 'Operational Study',
        studyType: study.studyType,
        title: study.studyType,
        area: study.area,
        department: null,
        completedBy: study.collectedById ? this.users.get(study.collectedById) : null,
        completedAt: study.publishedAt || study.createdAt,
        status: 'Published'
      });
    });

    // Sort by completion date (most recent first) and limit
    return completedItems
      .sort((a, b) => {
        const aDate = a.completedAt ? new Date(a.completedAt).getTime() : 0;
        const bDate = b.completedAt ? new Date(b.completedAt).getTime() : 0;
        return bDate - aDate;
      })
      .slice(0, limit);
  }

  // Document Management Methods
  async getDocument(id: string): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async getDocuments(): Promise<Document[]> {
    return Array.from(this.documents.values());
  }

  async getDocumentsByEngagement(engagementId: string): Promise<Document[]> {
    return Array.from(this.documents.values())
      .filter(doc => doc.engagementId === engagementId);
  }

  async getDocumentsByUploader(uploaderId: string): Promise<Document[]> {
    return Array.from(this.documents.values())
      .filter(doc => doc.uploadedById === uploaderId);
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const id = randomUUID();
    const now = new Date();
    const newDoc: Document = {
      id,
      ...document,
      description: document.description || null,
      category: document.category || null,
      tags: document.tags || null,
      isPublic: document.isPublic ?? false,
      storageUrl: document.storageUrl || null,
      lastAccessedAt: null,
      downloadCount: 0,
      createdAt: now,
      updatedAt: now
    };
    this.documents.set(id, newDoc);
    return newDoc;
  }

  async updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined> {
    const existing = this.documents.get(id);
    if (!existing) return undefined;
    
    const updated: Document = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.documents.set(id, updated);
    return updated;
  }

  async deleteDocument(id: string): Promise<boolean> {
    return this.documents.delete(id);
  }

  async incrementDocumentDownload(id: string): Promise<void> {
    const doc = this.documents.get(id);
    if (doc) {
      doc.downloadCount = (doc.downloadCount || 0) + 1;
      doc.lastAccessedAt = new Date();
      this.documents.set(id, doc);
    }
  }

  // Internal Meetings
  async getInternalMeeting(id: string): Promise<InternalMeeting | undefined> {
    return this.internalMeetings.get(id);
  }

  async getInternalMeetings(): Promise<InternalMeeting[]> {
    return Array.from(this.internalMeetings.values())
      .filter(m => m.isActive)
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  async getInternalMeetingsByOwner(ownerId: string): Promise<InternalMeeting[]> {
    return Array.from(this.internalMeetings.values())
      .filter(m => m.ownerId === ownerId && m.isActive)
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  async createInternalMeeting(insertMeeting: InsertInternalMeeting): Promise<InternalMeeting> {
    const id = randomUUID();
    const now = new Date();
    const meeting: InternalMeeting = {
      ...insertMeeting,
      id,
      isRecurring: insertMeeting.isRecurring ?? false,
      recurrencePattern: insertMeeting.recurrencePattern ?? null,
      department: insertMeeting.department ?? null,
      isActive: insertMeeting.isActive ?? true,
      nextMeetingDate: insertMeeting.nextMeetingDate ?? null,
      outlookEventId: insertMeeting.outlookEventId ?? null,
      outlookSeriesMasterId: insertMeeting.outlookSeriesMasterId ?? null,
      createdAt: now,
      updatedAt: now
    };
    this.internalMeetings.set(id, meeting);
    return meeting;
  }

  async updateInternalMeeting(id: string, updates: Partial<InsertInternalMeeting>): Promise<InternalMeeting | undefined> {
    const existing = this.internalMeetings.get(id);
    if (!existing) return undefined;
    
    const updated: InternalMeeting = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.internalMeetings.set(id, updated);
    return updated;
  }

  async deleteInternalMeeting(id: string): Promise<boolean> {
    return this.internalMeetings.delete(id);
  }

  // Meeting Agendas
  async getMeetingAgenda(id: string): Promise<MeetingAgenda | undefined> {
    return this.meetingAgendas.get(id);
  }

  async getMeetingAgendasByMeeting(meetingId: string): Promise<MeetingAgenda[]> {
    return Array.from(this.meetingAgendas.values())
      .filter(a => a.meetingId === meetingId)
      .sort((a, b) => b.meetingDate.getTime() - a.meetingDate.getTime());
  }

  async createMeetingAgenda(insertAgenda: InsertMeetingAgenda): Promise<MeetingAgenda> {
    const id = randomUUID();
    const now = new Date();
    const agenda: MeetingAgenda = {
      ...insertAgenda,
      id,
      status: insertAgenda.status ?? 'draft',
      finalizedAt: insertAgenda.finalizedAt ?? null,
      createdAt: now,
      updatedAt: now
    };
    this.meetingAgendas.set(id, agenda);
    return agenda;
  }

  async updateMeetingAgenda(id: string, updates: Partial<InsertMeetingAgenda>): Promise<MeetingAgenda | undefined> {
    const existing = this.meetingAgendas.get(id);
    if (!existing) return undefined;
    
    const updated: MeetingAgenda = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.meetingAgendas.set(id, updated);
    return updated;
  }

  async deleteMeetingAgenda(id: string): Promise<boolean> {
    return this.meetingAgendas.delete(id);
  }

  // Meeting Notes
  async getMeetingNotes(id: string): Promise<MeetingNotes | undefined> {
    return this.meetingNotes.get(id);
  }

  async getMeetingNotesByMeeting(meetingId: string): Promise<MeetingNotes[]> {
    return Array.from(this.meetingNotes.values())
      .filter(n => n.meetingId === meetingId)
      .sort((a, b) => b.meetingDate.getTime() - a.meetingDate.getTime());
  }

  async createMeetingNotes(insertNotes: InsertMeetingNotes): Promise<MeetingNotes> {
    const id = randomUUID();
    const now = new Date();
    const notes: MeetingNotes = {
      ...insertNotes,
      id,
      agendaId: insertNotes.agendaId ?? null,
      keyDiscussions: insertNotes.keyDiscussions ?? null,
      decisions: insertNotes.decisions ?? null,
      actionItems: insertNotes.actionItems ?? null,
      followUpRequired: insertNotes.followUpRequired ?? false,
      reviewedById: insertNotes.reviewedById ?? null,
      reviewedAt: insertNotes.reviewedAt ?? null,
      createdAt: now,
      updatedAt: now
    };
    this.meetingNotes.set(id, notes);
    return notes;
  }

  async updateMeetingNotes(id: string, updates: Partial<InsertMeetingNotes>): Promise<MeetingNotes | undefined> {
    const existing = this.meetingNotes.get(id);
    if (!existing) return undefined;
    
    const updated: MeetingNotes = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.meetingNotes.set(id, updated);
    return updated;
  }

  async deleteMeetingNotes(id: string): Promise<boolean> {
    return this.meetingNotes.delete(id);
  }

  // Meeting Files
  async getMeetingFile(id: string): Promise<MeetingFile | undefined> {
    return this.meetingFiles.get(id);
  }

  async getMeetingFilesByMeeting(meetingId: string): Promise<MeetingFile[]> {
    return Array.from(this.meetingFiles.values())
      .filter(f => f.meetingId === meetingId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createMeetingFile(insertFile: InsertMeetingFile): Promise<MeetingFile> {
    const id = randomUUID();
    const file: MeetingFile = {
      ...insertFile,
      id,
      meetingId: insertFile.meetingId ?? null,
      agendaId: insertFile.agendaId ?? null,
      notesId: insertFile.notesId ?? null,
      storageUrl: insertFile.storageUrl ?? null,
      description: insertFile.description ?? null,
      outlookAttachmentId: insertFile.outlookAttachmentId ?? null,
      createdAt: new Date()
    };
    this.meetingFiles.set(id, file);
    return file;
  }

  async deleteMeetingFile(id: string): Promise<boolean> {
    return this.meetingFiles.delete(id);
  }
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByReplitId(replitId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.replitId, replitId));
    return user || undefined;
  }

  async createReplitUser(userData: any): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        fullName: userData.fullName,
        email: userData.email,
        replitId: userData.replitId,
        firstName: userData.firstName,
        lastName: userData.lastName,
        profileImageUrl: userData.profileImageUrl,
        role: userData.role,
        isReplitAuth: true,
        isActive: true,
        isSuperAdmin: false,
      })
      .returning();
    return user;
  }

  async updateUserReplitInfo(userData: any): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        replitId: userData.replitId,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        profileImageUrl: userData.profileImageUrl,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userData.id))
      .returning();
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        ...insertUser,
        isActive: insertUser.isActive ?? true,
        isSuperAdmin: insertUser.isSuperAdmin ?? false,
      })
      .returning();
    return user;
  }

  // Engagements
  async getEngagement(id: string): Promise<Engagement | undefined> {
    const [engagement] = await db.select().from(engagements).where(eq(engagements.id, id));
    return engagement || undefined;
  }

  async getEngagements(): Promise<Engagement[]> {
    return await db.select().from(engagements);
  }

  async createEngagement(insertEngagement: InsertEngagement): Promise<Engagement> {
    const [engagement] = await db
      .insert(engagements)
      .values(insertEngagement)
      .returning();
    return engagement;
  }

  async updateEngagement(id: string, updates: Partial<InsertEngagement>): Promise<Engagement | undefined> {
    const [engagement] = await db
      .update(engagements)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(engagements.id, id))
      .returning();
    return engagement || undefined;
  }

  // Schedule Templates
  async getScheduleTemplate(id: string): Promise<ScheduleTemplate | undefined> {
    const [template] = await db.select().from(scheduleTemplates).where(eq(scheduleTemplates.id, id));
    return template || undefined;
  }

  async getScheduleTemplates(): Promise<ScheduleTemplate[]> {
    return await db.select().from(scheduleTemplates);
  }

  async getDefaultScheduleTemplate(): Promise<ScheduleTemplate | undefined> {
    const [template] = await db.select().from(scheduleTemplates).where(eq(scheduleTemplates.isDefault, true));
    return template || undefined;
  }

  async createScheduleTemplate(insertTemplate: InsertScheduleTemplate): Promise<ScheduleTemplate> {
    const [template] = await db
      .insert(scheduleTemplates)
      .values(insertTemplate)
      .returning();
    return template;
  }

  async updateScheduleTemplate(id: string, updates: Partial<InsertScheduleTemplate>): Promise<ScheduleTemplate | undefined> {
    const [template] = await db
      .update(scheduleTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(scheduleTemplates.id, id))
      .returning();
    return template || undefined;
  }

  async deleteScheduleTemplate(id: string): Promise<boolean> {
    const result = await db.delete(scheduleTemplates).where(eq(scheduleTemplates.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Template Tasks
  async getTemplateTask(id: string): Promise<TemplateTask | undefined> {
    const [task] = await db.select().from(templateTasks).where(eq(templateTasks.id, id));
    return task || undefined;
  }

  async getTemplateTasksByTemplate(templateId: string): Promise<TemplateTask[]> {
    return await db.select().from(templateTasks).where(eq(templateTasks.templateId, templateId));
  }

  async createTemplateTask(insertTask: InsertTemplateTask): Promise<TemplateTask> {
    const [task] = await db
      .insert(templateTasks)
      .values(insertTask)
      .returning();
    return task;
  }

  async updateTemplateTask(id: string, updates: Partial<InsertTemplateTask>): Promise<TemplateTask | undefined> {
    const [task] = await db
      .update(templateTasks)
      .set(updates)
      .where(eq(templateTasks.id, id))
      .returning();
    return task || undefined;
  }

  async deleteTemplateTask(id: string): Promise<boolean> {
    const result = await db.delete(templateTasks).where(eq(templateTasks.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Master Schedules (Generated Tasks)
  async getMasterSchedule(id: string): Promise<MasterSchedule | undefined> {
    const [schedule] = await db.select().from(masterSchedules).where(eq(masterSchedules.id, id));
    return schedule || undefined;
  }

  async getMasterSchedulesByEngagement(engagementId: string): Promise<MasterSchedule[]> {
    return await db.select().from(masterSchedules).where(eq(masterSchedules.engagementId, engagementId));
  }

  async getMasterSchedulesByUser(userId: string): Promise<MasterSchedule[]> {
    return await db.select().from(masterSchedules).where(eq(masterSchedules.assignedUserId, userId));
  }

  async createMasterSchedule(insertSchedule: InsertMasterSchedule): Promise<MasterSchedule> {
    const [schedule] = await db
      .insert(masterSchedules)
      .values(insertSchedule)
      .returning();
    return schedule;
  }

  async updateMasterSchedule(id: string, updates: Partial<InsertMasterSchedule>): Promise<MasterSchedule | undefined> {
    const [schedule] = await db
      .update(masterSchedules)
      .set(updates)
      .where(eq(masterSchedules.id, id))
      .returning();
    return schedule || undefined;
  }

  async deleteMasterSchedule(id: string): Promise<boolean> {
    const result = await db.delete(masterSchedules).where(eq(masterSchedules.id, id));
    return (result.rowCount || 0) > 0;
  }

  async bulkDeleteMasterSchedules(taskIds: string[]): Promise<boolean> {
    // Use a transaction for bulk delete
    try {
      await db.transaction(async (tx) => {
        for (const id of taskIds) {
          await tx.delete(masterSchedules).where(eq(masterSchedules.id, id));
        }
      });
      return true;
    } catch (error) {
      console.error('Bulk delete failed:', error);
      return false;
    }
  }

  async generateFromTemplate(engagementId: string, templateId: string, startDate: Date): Promise<MasterSchedule[]> {
    // Get template tasks
    const tasks = await this.getTemplateTasksByTemplate(templateId);
    
    // Generate master schedules from template
    const generatedSchedules: MasterSchedule[] = [];
    
    for (const task of tasks) {
      const taskStartDate = new Date(startDate);
      taskStartDate.setDate(startDate.getDate() + Number(task.offsetDays));
      
      const taskEndDate = new Date(taskStartDate);
      if (task.durationHours) {
        taskEndDate.setHours(taskStartDate.getHours() + Number(task.durationHours || 0));
      } else {
        taskEndDate.setDate(taskStartDate.getDate() + Number(task.durationDays));
      }

      const insertSchedule: InsertMasterSchedule = {
        engagementId,
        taskName: task.taskName,
        description: task.description,
        startDate: taskStartDate,
        endDate: taskEndDate,
        assignedUserId: null,
        status: "Pending",
        dependencies: task.dependencies,
        priority: task.priority,
        completionPercentage: 0,
        week: task.week,
      };

      const schedule = await this.createMasterSchedule(insertSchedule);
      generatedSchedules.push(schedule);
    }

    return generatedSchedules;
  }

  // Task Updates
  async getTaskUpdate(id: string): Promise<TaskUpdate | undefined> {
    const [update] = await db.select().from(taskUpdates).where(eq(taskUpdates.id, id));
    return update || undefined;
  }

  async getTaskUpdatesByTask(taskId: string): Promise<TaskUpdate[]> {
    return await db.select().from(taskUpdates).where(eq(taskUpdates.taskId, taskId));
  }

  async getTaskUpdatesByUser(userId: string): Promise<TaskUpdate[]> {
    return await db.select().from(taskUpdates).where(eq(taskUpdates.updatedById, userId));
  }

  async createTaskUpdate(insertUpdate: InsertTaskUpdate): Promise<TaskUpdate> {
    const [update] = await db
      .insert(taskUpdates)
      .values(insertUpdate)
      .returning();
    return update;
  }

  async updateTaskUpdate(id: string, updates: Partial<InsertTaskUpdate>): Promise<TaskUpdate | undefined> {
    const [update] = await db
      .update(taskUpdates)
      .set(updates)
      .where(eq(taskUpdates.id, id))
      .returning();
    return update || undefined;
  }

  async deleteTaskUpdate(id: string): Promise<boolean> {
    const result = await db.delete(taskUpdates).where(eq(taskUpdates.id, id));
    return (result.rowCount || 0) > 0;
  }

  // File Attachments
  async getFileAttachment(id: string): Promise<FileAttachment | undefined> {
    const [attachment] = await db.select().from(fileAttachments).where(eq(fileAttachments.id, id));
    return attachment || undefined;
  }

  async getFileAttachmentsByTaskUpdate(taskUpdateId: string): Promise<FileAttachment[]> {
    return await db.select().from(fileAttachments).where(eq(fileAttachments.taskUpdateId, taskUpdateId));
  }

  async getFileAttachmentsByAreaSequence(areaSequenceId: string): Promise<FileAttachment[]> {
    return await db.select().from(fileAttachments).where(eq(fileAttachments.areaSequenceId, areaSequenceId));
  }

  async createFileAttachment(insertAttachment: InsertFileAttachment): Promise<FileAttachment> {
    const [attachment] = await db
      .insert(fileAttachments)
      .values(insertAttachment)
      .returning();
    return attachment;
  }

  async updateFileAttachment(id: string, updates: Partial<InsertFileAttachment>): Promise<FileAttachment | undefined> {
    const [attachment] = await db
      .update(fileAttachments)
      .set(updates)
      .where(eq(fileAttachments.id, id))
      .returning();
    return attachment || undefined;
  }

  async deleteFileAttachment(id: string): Promise<boolean> {
    const result = await db.delete(fileAttachments).where(eq(fileAttachments.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Area Sequences
  async getAreaSequence(id: string): Promise<AreaSequence | undefined> {
    const [sequence] = await db.select().from(areaSequences).where(eq(areaSequences.id, id));
    return sequence || undefined;
  }

  async getAreaSequences(): Promise<AreaSequence[]> {
    return await db.select().from(areaSequences);
  }

  async getAreaSequencesByEngagement(engagementId: string): Promise<AreaSequence[]> {
    return await db.select().from(areaSequences).where(eq(areaSequences.engagementId, engagementId));
  }

  async getAreaSequencesByInterviewer(interviewerId: string): Promise<AreaSequence[]> {
    return await db.select().from(areaSequences).where(eq(areaSequences.interviewerId, interviewerId));
  }

  async createAreaSequence(insertSequence: InsertAreaSequence): Promise<AreaSequence> {
    const [sequence] = await db
      .insert(areaSequences)
      .values(insertSequence)
      .returning();
    return sequence;
  }

  async updateAreaSequence(id: string, updates: Partial<InsertAreaSequence>): Promise<AreaSequence | undefined> {
    const [sequence] = await db
      .update(areaSequences)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(areaSequences.id, id))
      .returning();
    return sequence || undefined;
  }

  async deleteAreaSequence(id: string): Promise<boolean> {
    const result = await db.delete(areaSequences).where(eq(areaSequences.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Client Contacts
  async getClientContact(id: string): Promise<ClientContact | undefined> {
    const [contact] = await db.select().from(clientContacts).where(eq(clientContacts.id, id));
    return contact || undefined;
  }

  async getClientContacts(): Promise<ClientContact[]> {
    return await db.select().from(clientContacts);
  }

  async getClientContactsByEngagement(engagementId: string): Promise<ClientContact[]> {
    return await db.select().from(clientContacts).where(eq(clientContacts.engagementId, engagementId));
  }

  async createClientContact(insertContact: InsertClientContact): Promise<ClientContact> {
    const [contact] = await db
      .insert(clientContacts)
      .values(insertContact)
      .returning();
    return contact;
  }

  async updateClientContact(id: string, updates: Partial<InsertClientContact>): Promise<ClientContact | undefined> {
    const [contact] = await db
      .update(clientContacts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(clientContacts.id, id))
      .returning();
    return contact || undefined;
  }

  async deleteClientContact(id: string): Promise<boolean> {
    const result = await db.delete(clientContacts).where(eq(clientContacts.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Operational Studies
  async getOperationalStudy(id: string): Promise<OperationalStudy | undefined> {
    const [study] = await db.select().from(operationalStudies).where(eq(operationalStudies.id, id));
    return study || undefined;
  }

  async getOperationalStudies(): Promise<OperationalStudy[]> {
    return await db.select().from(operationalStudies);
  }

  async getOperationalStudiesByEngagement(engagementId: string): Promise<OperationalStudy[]> {
    return await db.select().from(operationalStudies).where(eq(operationalStudies.engagementId, engagementId));
  }

  async getOperationalStudiesByCollector(collectedById: string): Promise<OperationalStudy[]> {
    return await db.select().from(operationalStudies).where(eq(operationalStudies.collectedById, collectedById));
  }

  async createOperationalStudy(insertStudy: InsertOperationalStudy): Promise<OperationalStudy> {
    const [study] = await db
      .insert(operationalStudies)
      .values({
        ...insertStudy,
        shift: insertStudy.shift ?? null,
        metrics: insertStudy.metrics ?? null,
        dataQualityScore: insertStudy.dataQualityScore ?? null,
        validatedAt: insertStudy.validatedAt ?? null,
        validatedById: insertStudy.validatedById ?? null,
        published: insertStudy.published ?? false,
        publishedAt: insertStudy.publishedAt ?? null,
      })
      .returning();
    return study;
  }

  async updateOperationalStudy(id: string, updates: Partial<InsertOperationalStudy>): Promise<OperationalStudy | undefined> {
    const [study] = await db
      .update(operationalStudies)
      .set(updates)
      .where(eq(operationalStudies.id, id))
      .returning();
    return study || undefined;
  }

  async deleteOperationalStudy(id: string): Promise<boolean> {
    const result = await db.delete(operationalStudies).where(eq(operationalStudies.id, id));
    return (result.rowCount || 0) > 0;
  }

  async publishOperationalStudy(id: string): Promise<OperationalStudy | undefined> {
    const [study] = await db
      .update(operationalStudies)
      .set({ 
        published: true, 
        publishedAt: new Date() 
      })
      .where(eq(operationalStudies.id, id))
      .returning();
    return study || undefined;
  }

  async listPublishedOperationalStudies(engagementId?: string): Promise<OperationalStudy[]> {
    const conditions = [eq(operationalStudies.published, true)];
    if (engagementId) {
      conditions.push(eq(operationalStudies.engagementId, engagementId));
    }

    return await db
      .select()
      .from(operationalStudies)
      .where(and(...conditions))
      .orderBy(desc(operationalStudies.publishedAt));
  }

  // Dashboard Methods
  async getDashboardSummary(engagementId?: string): Promise<{
    scheduleAttainment: number;
    percentComplete: number;
    totalTasks: number;
    completedTasks: number;
    overdueCount: number;
  }> {
    const conditions = engagementId ? [eq(masterSchedules.engagementId, engagementId)] : [];
    
    const tasks = await db
      .select()
      .from(masterSchedules)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.status === 'Completed').length;
    const now = new Date();
    const overdueCount = tasks.filter(task => 
      task.status !== 'Completed' && 
      new Date(task.endDate) < now
    ).length;

    // Calculate schedule attainment (tasks completed on time)
    const completedOnTime = tasks.filter(task => 
      task.status === 'Completed' && 
      task.endDate && 
      new Date(task.endDate) >= now
    ).length;
    
    const scheduleAttainment = totalTasks > 0 
      ? Math.round((completedOnTime / totalTasks) * 100) 
      : 0;

    const percentComplete = totalTasks > 0 
      ? Math.round((completedTasks / totalTasks) * 100) 
      : 0;

    return {
      scheduleAttainment,
      percentComplete,
      totalTasks,
      completedTasks,
      overdueCount
    };
  }

  async getCurrentWeekTasks(engagementId?: string): Promise<any[]> {
    const startOfWeek = (date: Date) => {
      const d = new Date(date);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
      return new Date(d.setDate(diff));
    };

    const endOfWeek = (date: Date) => {
      const d = new Date(startOfWeek(date));
      d.setDate(d.getDate() + 6);
      return d;
    };

    const now = new Date();
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);

    const conditions = engagementId ? [eq(masterSchedules.engagementId, engagementId)] : [];
    
    const tasks = await db
      .select()
      .from(masterSchedules)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    // Filter tasks scheduled for current week
    const weekTasks = tasks.filter(task => {
      const taskDate = new Date(task.endDate);
      return taskDate >= weekStart && taskDate <= weekEnd;
    });

    // Enrich with user information
    const enrichedTasks = await Promise.all(weekTasks.map(async task => {
      const assignedUser = task.assignedUserId 
        ? await this.getUser(task.assignedUserId)
        : null;
      return {
        ...task,
        assignedUser
      };
    }));

    return enrichedTasks;
  }

  async getCompletedWorkItems(engagementId?: string, limit: number = 50): Promise<any[]> {
    const completedItems: any[] = [];

    // Get completed tasks
    const taskConditions = [eq(masterSchedules.status, 'Completed')];
    if (engagementId) {
      taskConditions.push(eq(masterSchedules.engagementId, engagementId));
    }

    const tasks = await db
      .select()
      .from(masterSchedules)
      .where(and(...taskConditions))
      .limit(limit);

    for (const task of tasks) {
      const completedBy = task.assignedUserId 
        ? await this.getUser(task.assignedUserId)
        : null;
      
      completedItems.push({
        id: task.id,
        type: 'Task',
        title: task.taskName,
        area: null,
        department: null,
        completedBy,
        completedAt: task.createdAt,
        status: task.status
      });
    }

    // Get completed area sequences
    const seqConditions = [eq(areaSequences.completionStatus, 'Completed')];
    if (engagementId) {
      seqConditions.push(eq(areaSequences.engagementId, engagementId));
    }

    const sequences = await db
      .select()
      .from(areaSequences)
      .where(and(...seqConditions))
      .limit(limit);

    for (const seq of sequences) {
      const completedBy = seq.interviewerId 
        ? await this.getUser(seq.interviewerId)
        : null;
      
      completedItems.push({
        id: seq.id,
        type: 'Area Sequence',
        title: `${seq.intervieweeName} - ${seq.title}`,
        area: null,
        department: seq.department,
        completedBy,
        completedAt: seq.updatedAt || seq.interviewDate,
        status: seq.completionStatus
      });
    }

    // Get published operational studies
    const studyConditions = [eq(operationalStudies.published, true)];
    if (engagementId) {
      studyConditions.push(eq(operationalStudies.engagementId, engagementId));
    }

    const studies = await db
      .select()
      .from(operationalStudies)
      .where(and(...studyConditions))
      .limit(limit);

    for (const study of studies) {
      const completedBy = study.collectedById 
        ? await this.getUser(study.collectedById)
        : null;
      
      completedItems.push({
        id: study.id,
        type: 'Operational Study',
        studyType: study.studyType,
        title: study.studyType,
        area: study.area,
        department: null,
        completedBy,
        completedAt: study.publishedAt || study.createdAt,
        status: 'Published'
      });
    }

    // Sort by completion date (most recent first) and limit
    return completedItems
      .sort((a, b) => {
        const aDate = a.completedAt ? new Date(a.completedAt).getTime() : 0;
        const bDate = b.completedAt ? new Date(b.completedAt).getTime() : 0;
        return bDate - aDate;
      })
      .slice(0, limit);
  }

  // Document Management Methods
  async getDocument(id: string): Promise<Document | undefined> {
    const [document] = await db.select().from(documents).where(eq(documents.id, id));
    return document || undefined;
  }

  async getDocuments(): Promise<Document[]> {
    return await db.select().from(documents);
  }

  async getDocumentsByEngagement(engagementId: string): Promise<Document[]> {
    return await db.select().from(documents).where(eq(documents.engagementId, engagementId));
  }

  async getDocumentsByUploader(uploaderId: string): Promise<Document[]> {
    return await db.select().from(documents).where(eq(documents.uploadedById, uploaderId));
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const [newDoc] = await db
      .insert(documents)
      .values(document)
      .returning();
    return newDoc;
  }

  async updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined> {
    const [document] = await db
      .update(documents)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(documents.id, id))
      .returning();
    return document || undefined;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const result = await db.delete(documents).where(eq(documents.id, id));
    return (result.rowCount || 0) > 0;
  }

  async incrementDocumentDownload(id: string): Promise<void> {
    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    if (doc) {
      await db
        .update(documents)
        .set({ 
          downloadCount: (doc.downloadCount || 0) + 1,
          lastAccessedAt: new Date() 
        })
        .where(eq(documents.id, id));
    }
  }

  // Internal Meetings
  async getInternalMeeting(id: string): Promise<InternalMeeting | undefined> {
    const [meeting] = await db.select().from(internalMeetings).where(eq(internalMeetings.id, id));
    return meeting || undefined;
  }

  async getInternalMeetings(): Promise<InternalMeeting[]> {
    return await db.select().from(internalMeetings).where(eq(internalMeetings.isActive, true));
  }

  async getInternalMeetingsByOwner(ownerId: string): Promise<InternalMeeting[]> {
    return await db.select().from(internalMeetings)
      .where(and(
        eq(internalMeetings.ownerId, ownerId),
        eq(internalMeetings.isActive, true)
      ));
  }

  async createInternalMeeting(insertMeeting: InsertInternalMeeting): Promise<InternalMeeting> {
    const [meeting] = await db
      .insert(internalMeetings)
      .values(insertMeeting)
      .returning();
    return meeting;
  }

  async updateInternalMeeting(id: string, updates: Partial<InsertInternalMeeting>): Promise<InternalMeeting | undefined> {
    const [meeting] = await db
      .update(internalMeetings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(internalMeetings.id, id))
      .returning();
    return meeting || undefined;
  }

  async deleteInternalMeeting(id: string): Promise<boolean> {
    const result = await db.delete(internalMeetings).where(eq(internalMeetings.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Meeting Agendas
  async getMeetingAgenda(id: string): Promise<MeetingAgenda | undefined> {
    const [agenda] = await db.select().from(meetingAgendas).where(eq(meetingAgendas.id, id));
    return agenda || undefined;
  }

  async getMeetingAgendasByMeeting(meetingId: string): Promise<MeetingAgenda[]> {
    return await db.select().from(meetingAgendas)
      .where(eq(meetingAgendas.meetingId, meetingId))
      .orderBy(desc(meetingAgendas.meetingDate));
  }

  async createMeetingAgenda(insertAgenda: InsertMeetingAgenda): Promise<MeetingAgenda> {
    const [agenda] = await db
      .insert(meetingAgendas)
      .values(insertAgenda)
      .returning();
    return agenda;
  }

  async updateMeetingAgenda(id: string, updates: Partial<InsertMeetingAgenda>): Promise<MeetingAgenda | undefined> {
    const [agenda] = await db
      .update(meetingAgendas)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(meetingAgendas.id, id))
      .returning();
    return agenda || undefined;
  }

  async deleteMeetingAgenda(id: string): Promise<boolean> {
    const result = await db.delete(meetingAgendas).where(eq(meetingAgendas.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Meeting Notes
  async getMeetingNotes(id: string): Promise<MeetingNotes | undefined> {
    const [notes] = await db.select().from(meetingNotes).where(eq(meetingNotes.id, id));
    return notes || undefined;
  }

  async getMeetingNotesByMeeting(meetingId: string): Promise<MeetingNotes[]> {
    return await db.select().from(meetingNotes)
      .where(eq(meetingNotes.meetingId, meetingId))
      .orderBy(desc(meetingNotes.meetingDate));
  }

  async createMeetingNotes(insertNotes: InsertMeetingNotes): Promise<MeetingNotes> {
    const [notes] = await db
      .insert(meetingNotes)
      .values(insertNotes)
      .returning();
    return notes;
  }

  async updateMeetingNotes(id: string, updates: Partial<InsertMeetingNotes>): Promise<MeetingNotes | undefined> {
    const [notes] = await db
      .update(meetingNotes)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(meetingNotes.id, id))
      .returning();
    return notes || undefined;
  }

  async deleteMeetingNotes(id: string): Promise<boolean> {
    const result = await db.delete(meetingNotes).where(eq(meetingNotes.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Meeting Files
  async getMeetingFile(id: string): Promise<MeetingFile | undefined> {
    const [file] = await db.select().from(meetingFiles).where(eq(meetingFiles.id, id));
    return file || undefined;
  }

  async getMeetingFilesByMeeting(meetingId: string): Promise<MeetingFile[]> {
    return await db.select().from(meetingFiles)
      .where(eq(meetingFiles.meetingId, meetingId))
      .orderBy(desc(meetingFiles.createdAt));
  }

  async createMeetingFile(insertFile: InsertMeetingFile): Promise<MeetingFile> {
    const [file] = await db
      .insert(meetingFiles)
      .values(insertFile)
      .returning();
    return file;
  }

  async deleteMeetingFile(id: string): Promise<boolean> {
    const result = await db.delete(meetingFiles).where(eq(meetingFiles.id, id));
    return (result.rowCount || 0) > 0;
  }
}

export const storage = new DatabaseStorage();
