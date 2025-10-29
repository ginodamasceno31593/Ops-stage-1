import { storage } from './storage';
import { randomUUID } from 'crypto';

async function seedTestData() {
  console.log('🌱 Starting test data seed for FindingsTable...');

  try {
    const engagementId = 'eng-demo-123';
    
    // Check if engagement exists, create if not
    let engagement = await storage.getEngagement(engagementId);
    if (!engagement) {
      engagement = await storage.createEngagement({
        id: engagementId,
        clientName: 'Demo Manufacturing Corp',
        facilityLocation: 'Detroit, MI',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        status: 'Active' as const,
        engagementManagerId: null,
        description: 'Sample engagement for demonstration purposes',
        industry: 'Manufacturing'
      });
      console.log('✅ Created demo engagement');
    } else {
      console.log('ℹ️  Demo engagement already exists');
    }
    
    // Create demo user for assignment
    const demoUser = {
      id: randomUUID(),
      username: 'test.specialist',
      password: 'test123',
      fullName: 'Test Specialist',
      email: 'test@brooksintl.com',
      role: 'Implementation Specialist' as const,
      isActive: true,
      isSuperAdmin: false,
      isMicrosoftAuth: false,
      isReplitAuth: false
    };
    
    // Check if user exists first
    let user = await storage.getUserByEmail(demoUser.email);
    if (!user) {
      user = await storage.createUser(demoUser);
      console.log('✅ Created test user');
    } else {
      console.log('ℹ️  Test user already exists');
    }
    
    const userId = user.id;
    const templateId = 'default-template';

    // 1. Create Sample Completed Master Schedule Tasks
    console.log('Creating completed Master Schedule tasks...');
    
    const tasks = [
      {
        engagementId,
        templateId,
        phase: 'Initial Assessment',
        taskName: 'Conduct Value Stream Mapping Workshop',
        description: 'Comprehensive analysis of current state value stream across production lines. Identified 8 key improvement opportunities.',
        assignedUserId: userId,
        startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        status: 'Completed' as const,
        priority: 'High' as const,
        dependencies: [],
        completionPercentage: 100,
        notes: 'Successfully mapped entire production flow. Identified bottlenecks at quality inspection stations.',
        deliverables: ['Value Stream Map', 'Bottleneck Analysis Report'],
        sopReference: 'VSM-001',
        templateReference: 'WBS 1.2',
        week: 1,
        actualHours: 16,
        assignedRole: 'Implementation Specialist'
      },
      {
        engagementId,
        templateId,
        phase: 'Data Collection',
        taskName: 'Analyze Production Metrics and KPIs',
        description: 'Deep dive into production performance data including OEE, throughput, and quality metrics.',
        assignedUserId: userId,
        startDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        status: 'Completed' as const,
        priority: 'High' as const,
        dependencies: [],
        completionPercentage: 100,
        notes: 'OEE currently at 65%. Identified 15% availability losses due to changeovers.',
        deliverables: ['KPI Dashboard', 'Performance Analysis Report'],
        sopReference: 'METRICS-002',
        templateReference: 'WBS 2.1',
        week: 2,
        actualHours: 12,
        assignedRole: 'Implementation Specialist'
      },
      {
        engagementId,
        templateId,
        phase: 'Analysis',
        taskName: 'Develop Cost-Benefit Analysis for Improvements',
        description: 'Financial analysis of proposed improvements with ROI calculations and payback periods.',
        assignedUserId: userId,
        startDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        status: 'Completed' as const,
        priority: 'Medium' as const,
        dependencies: [],
        completionPercentage: 100,
        notes: 'Projected annual savings of $2.3M with 8-month payback period.',
        deliverables: ['Cost-Benefit Analysis', 'ROI Projections'],
        sopReference: 'FIN-003',
        templateReference: 'WBS 3.2',
        week: 3,
        actualHours: 20,
        assignedRole: 'Implementation Specialist'
      },
      {
        engagementId,
        templateId,
        phase: 'Recommendations',
        taskName: 'Create Implementation Roadmap',
        description: 'Detailed 12-month implementation plan with milestones, resource requirements, and risk mitigation strategies.',
        assignedUserId: userId,
        startDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        status: 'Completed' as const,
        priority: 'High' as const,
        dependencies: [],
        completionPercentage: 100,
        notes: 'Roadmap approved by executive team. Phase 1 implementation to begin next month.',
        deliverables: ['Implementation Roadmap', 'Resource Plan', 'Risk Matrix'],
        sopReference: 'IMPL-004',
        templateReference: 'WBS 4.1',
        week: 4,
        actualHours: 24,
        assignedRole: 'Implementation Specialist'
      },
      {
        engagementId,
        templateId,
        phase: 'Initial Assessment',
        taskName: 'Conduct Gemba Walk and Initial Observations',
        description: 'Shop floor observations to understand current state operations and identify improvement opportunities.',
        assignedUserId: userId,
        startDate: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000),
        actualStartDate: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
        actualEndDate: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000),
        status: 'Completed' as const,
        priority: 'Medium' as const,
        dependencies: [],
        completionPercentage: 100,
        notes: 'Observed significant 5S opportunities. Excess inventory visible throughout production floor.',
        deliverables: ['Gemba Walk Report', 'Initial Findings Document'],
        sopReference: 'GEMBA-001',
        templateReference: 'WBS 1.1',
        week: 1,
        actualHours: 8,
        assignedRole: 'Implementation Specialist'
      }
    ];

    for (const task of tasks) {
      await storage.createMasterSchedule(task);
    }
    console.log(`✅ Created ${tasks.length} completed Master Schedule tasks`);

    // 2. Create Sample Completed Area Sequences
    console.log('Creating completed Area Sequences...');
    
    const areaSequences = [
      {
        engagementId,
        intervieweeName: 'Sarah Mitchell',
        title: 'Operations Manager',
        department: 'Manufacturing',
        tenureOrganization: '8 years',
        tenureDepartment: '3 years',
        interviewerId: userId,
        interviewDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        duration: 60,
        workflowNotes: 'Current workflow involves manual handoffs between stations with some bottlenecks identified at quality check points.',
        tourNotes: 'Plant layout shows clear flow from receiving through shipping. Some areas appear cluttered with WIP inventory.',
        workflowInput: 'Raw materials from Receiving Department in standardized containers.',
        workflowOutput: 'Finished goods to Packaging Department. Quality reports to QA Manager.',
        performanceGaps: {
          qualityIssues: 'Occasional rework needed due to material inconsistencies',
          efficiencyGaps: 'Machine downtime averaging 15% higher than target',
          communicationGaps: 'Delays in shift handoff information transfer'
        },
        operatingModelData: {
          processSteps: ['Material Receipt', 'Setup', 'Production Run', 'Quality Check', 'Packaging Prep'],
          cycleTime: '45 minutes per batch',
          qualityMetrics: '98.5% first pass yield'
        },
        resourceRequirements: {
          staffing: '2 operators per line, 1 quality technician',
          equipment: '2 production lines, 1 quality station',
          materials: 'Raw materials inventory for 3 days production'
        },
        expectationsMatrix: {
          fromUpstream: 'Materials on time and to specification',
          toDownstream: 'Finished goods meeting quality standards on schedule',
          supportServices: 'Maintenance response within 2 hours'
        },
        organizationalData: {
          reportingStructure: 'Reports to Plant Manager',
          teamSize: 12,
          directReports: 2
        },
        keyAccountabilities: [
          'Daily production targets achievement',
          'Quality standards compliance',
          'Team safety and development'
        ],
        metrics: ['OEE', 'First Pass Yield', 'On-Time Delivery', 'Safety Incidents'],
        completionStatus: 'Completed' as const,
        completionPercentage: 100,
        overallNotes: 'Comprehensive assessment completed. Key findings documented and action items identified.',
        keyFindings: [
          'Significant opportunity for automation in material handling',
          'Cross-training needed to improve flexibility',
          'Communication gaps between shifts causing delays'
        ],
        recommendations: [
          'Implement automated guided vehicles for material transport',
          'Develop comprehensive cross-training program',
          'Establish standardized shift handoff procedures'
        ]
      },
      {
        engagementId,
        intervieweeName: 'Mark Rodriguez',
        title: 'Line Supervisor',
        department: 'Manufacturing',
        tenureOrganization: '5 years',
        tenureDepartment: '5 years',
        interviewerId: userId,
        interviewDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        duration: 45,
        workflowNotes: 'Direct supervision of assembly line operations. Manages 8 operators across two shifts.',
        tourNotes: 'Well-organized workstations but tool placement could be optimized.',
        workflowInput: 'Sub-assemblies from upstream stations, work orders from planning.',
        workflowOutput: 'Completed assemblies to testing department.',
        performanceGaps: {
          trainingGaps: 'New operators take 3+ weeks to reach full productivity',
          equipmentIssues: 'Aging equipment causing increased maintenance needs',
          processGaps: 'Lack of standardized work instructions'
        },
        operatingModelData: {
          dailyOutput: '250 units average',
          shiftPattern: '2 shifts, 5 days/week',
          utilization: '78% average line utilization'
        },
        resourceRequirements: {
          staffing: '4 operators per shift minimum',
          tools: 'Basic hand tools and pneumatic drivers',
          space: '2000 sq ft assembly area'
        },
        expectationsMatrix: {
          fromManagement: 'Meet daily production targets and quality standards',
          toOperators: 'Clear instructions and support',
          interdepartmental: 'Timely material delivery and quality feedback'
        },
        organizationalData: {
          reportingStructure: 'Reports to Operations Manager',
          teamSize: 8,
          directReports: 8
        },
        keyAccountabilities: [
          'Daily production schedule attainment',
          'Team training and development',
          'Safety compliance'
        ],
        metrics: ['Units per hour', 'Quality defects', 'Attendance', 'Safety compliance'],
        completionStatus: 'Completed' as const,
        completionPercentage: 100,
        overallNotes: 'Experienced supervisor with deep process knowledge. Key resource for improvement initiatives.',
        keyFindings: [
          'Need for standardized work instructions',
          'Tool organization improvements needed',
          'Cross-training opportunities identified'
        ],
        recommendations: [
          'Implement visual work instructions at each station',
          '5S implementation for tool organization',
          'Develop skills matrix and training plan'
        ]
      },
      {
        engagementId,
        intervieweeName: 'Jennifer Chen',
        title: 'Quality Control Manager',
        department: 'Quality',
        tenureOrganization: '6 years',
        tenureDepartment: '4 years',
        interviewerId: userId,
        interviewDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        duration: 50,
        workflowNotes: 'Oversees all quality control processes including incoming, in-process, and final inspection.',
        tourNotes: 'QC lab well-equipped but layout could be optimized for flow.',
        workflowInput: 'Samples from production, specifications from engineering.',
        workflowOutput: 'Quality reports, non-conformance notices, approval certificates.',
        performanceGaps: {
          dataManagement: 'Manual data entry causing delays in reporting',
          preventiveApproach: 'Reactive rather than preventive quality approach',
          supplierQuality: 'Incoming material quality issues'
        },
        operatingModelData: {
          inspectionRate: '100% for critical characteristics, sampling for others',
          defectRate: '2.5% overall defect rate',
          responseTime: '2-hour average for quality issues'
        },
        resourceRequirements: {
          staffing: '6 quality inspectors, 2 lab technicians',
          equipment: 'CMM, hardness testers, optical comparators',
          systems: 'Quality management software needed'
        },
        expectationsMatrix: {
          fromProduction: 'Timely quality feedback and support',
          toManagement: 'Quality metrics and improvement recommendations',
          regulatory: 'Compliance with ISO standards'
        },
        organizationalData: {
          reportingStructure: 'Reports to Plant Manager',
          teamSize: 8,
          directReports: 8
        },
        keyAccountabilities: [
          'Quality system maintenance',
          'Customer complaint resolution',
          'Supplier quality management',
          'Regulatory compliance'
        ],
        metrics: ['Defect rates', 'Customer complaints', 'Supplier quality', 'Audit scores'],
        completionStatus: 'Completed' as const,
        completionPercentage: 100,
        overallNotes: 'Strong technical expertise. Opportunity to shift to more preventive approach.',
        keyFindings: [
          'Need for automated data collection',
          'Opportunity for statistical process control implementation',
          'Supplier quality improvement needed'
        ],
        recommendations: [
          'Implement digital quality management system',
          'Deploy SPC at critical control points',
          'Develop supplier quality program'
        ]
      }
    ];

    for (const sequence of areaSequences) {
      await storage.createAreaSequence(sequence);
    }
    console.log(`✅ Created ${areaSequences.length} completed Area Sequences`);

    // 3. Create Sample Published Operational Studies
    console.log('Creating published Operational Studies...');
    
    const operationalStudies = [
      {
        engagementId,
        studyType: 'DILO Study' as const,
        area: 'Assembly Line A',
        shift: 'Day Shift',
        date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        collectedById: userId,
        data: {
          observedPersonnel: 'John Smith - Assembly Operator',
          startTime: '08:00 AM',
          endTime: '04:00 PM',
          totalDurationMinutes: 480,
          valueAdded: 285,
          nonValueAdded: 120,
          necessaryNonValueAdded: 75,
          activities: [
            { time: '08:00', activity: 'Setup workstation', category: 'Necessary Non-Value Added', duration: 15 },
            { time: '08:15', activity: 'Assembly operations', category: 'Value Added', duration: 120 },
            { time: '10:15', activity: 'Break', category: 'Non-Value Added', duration: 15 },
            { time: '10:30', activity: 'Assembly operations continued', category: 'Value Added', duration: 165 },
            { time: '01:15', activity: 'Lunch', category: 'Non-Value Added', duration: 30 },
            { time: '01:45', activity: 'Material handling and prep', category: 'Necessary Non-Value Added', duration: 60 },
            { time: '02:45', activity: 'Quality inspections', category: 'Necessary Non-Value Added', duration: 45 },
            { time: '03:30', activity: 'Cleanup and documentation', category: 'Non-Value Added', duration: 30 }
          ],
          keyFindings: 'Operator spending 25% of time on non-value added activities. Material staging could reduce walking distance by 40%.',
          recommendations: 'Implement 5S in work area. Relocate frequently used tools closer to workstation. Consider automated material delivery.'
        },
        metrics: {
          productivity: 5.94,
          efficiency: 7.52,
          utilization: 8.25,
          qualityRate: 9.87
},
        dataQualityScore: 9.5,
        validatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        validatedById: userId,
        published: true,
        publishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      },
      {
        engagementId,
        studyType: 'SFM Evaluation' as const,
        area: 'Receiving Dock',
        shift: 'Night Shift',
        date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        collectedById: userId,
        data: {
          observedPersonnel: 'Team Assessment - 5 warehouse associates',
          startTime: '10:00 PM',
          endTime: '06:00 AM',
          totalDurationMinutes: 480,
          shopFloorManagement: {
            visualManagement: 3,
            standardWork: 2,
            dailyManagement: 2,
            problemSolving: 3,
            continuousImprovement: 2
          },
          assessment: 'Current SFM maturity level at 2.4/5. Visual boards present but not consistently updated.',
          keyFindings: 'Lack of consistent leader standard work. Visual boards exist but not driving daily decisions.',
          recommendations: 'Implement tiered accountability meetings. Refresh visual boards with real-time metrics.'
        },
        metrics: {
          overallScore: 4.8,
          visualManagementScore: 6.0,
          standardWorkScore: 4.0,
          leadershipEngagement: 5.5
},
        dataQualityScore: 9.0,
        validatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        validatedById: userId,
        published: true,
        publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      },
      {
        engagementId,
        studyType: 'PAM Operations' as const,
        area: 'QC Lab',
        shift: null,
        date: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
        collectedById: userId,
        data: {
          observedPersonnel: 'Quality Department - 8 inspectors',
          startTime: '07:00 AM',
          endTime: '05:00 PM',
          totalDurationMinutes: 600,
          peopleAndTeamwork: {
            score: 72,
            notes: 'Good team collaboration but inconsistent cross-training'
          },
          processExcellence: {
            score: 68,
            notes: 'Standard procedures exist but need updating'
          },
          performanceManagement: {
            score: 65,
            notes: 'KPIs tracked but not visually displayed'
          },
          plantAndEquipment: {
            score: 78,
            notes: 'Equipment well-maintained, calibration current'
          },
          keyFindings: 'Strong technical capabilities but gaps in visual performance management.',
          recommendations: 'Implement visual performance boards. Develop skills matrix for cross-training.'
        },
        metrics: {
          overallPAMScore: 7.07,
          peopleScore: 7.2,
          processScore: 6.8,
          performanceScore: 6.5,
          plantScore: 7.8
},
        dataQualityScore: 9.2,
        validatedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        validatedById: userId,
        published: true,
        publishedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
      }
    ];

    for (const study of operationalStudies) {
      await storage.createOperationalStudy(study);
    }
    console.log(`✅ Created ${operationalStudies.length} published Operational Studies`);

    console.log('\n🎉 Test data seed completed successfully!');
    console.log('\nSummary:');
    console.log(`  - ${tasks.length} completed Master Schedule tasks`);
    console.log(`  - ${areaSequences.length} completed Area Sequences`);
    console.log(`  - ${operationalStudies.length} published Operational Studies`);
    console.log('\nYou can now test the FindingsTable and PowerPoint generation features!');

  } catch (error) {
    console.error('❌ Error seeding test data:', error);
    throw error;
  }
}

// Run the seed function
seedTestData().catch((err) => {
  console.error('Failed to seed test data:', err);
  process.exit(1);
});