import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Table, 
  Layers, 
  ArrowRight, 
  Edit, 
  Download,
  Factory,
  ChartLine,
  Eye,
  Clock,
  Users,
  AlertTriangle,
  Cog
} from 'lucide-react';

interface Study {
  id: string;
  name: string;
  type: 'form' | 'template' | 'both';
  description: string;
  icon: React.ReactNode;
}

const studies: Study[] = [
  {
    id: 'sfm_evaluation',
    name: 'SFM Evaluation Matrix Operations',
    type: 'form',
    description: 'System for Managing evaluation with area manager and supervisor metrics',
    icon: <Edit className="w-6 h-6" />
  },
  {
    id: 'pam_operations',
    name: 'PAM Operations and Manufacturing',
    type: 'template',
    description: 'Profit Attainment Manager for operations with 52-week data analysis',
    icon: <ChartLine className="w-6 h-6" />
  },
  {
    id: 'dilo_study',
    name: 'Day In The Life Of (DILO) Study',
    type: 'both',
    description: 'Detailed observation study with time tracking and activity analysis',
    icon: <Clock className="w-6 h-6" />
  },
  {
    id: 'schedule_attainment',
    name: 'Schedule Attainment Study',
    type: 'template',
    description: 'Analysis of schedule execution performance over time periods',
    icon: <Table className="w-6 h-6" />
  },
  {
    id: 'standards_comparison',
    name: 'Standards Comparison Study',
    type: 'template',
    description: 'Comparison of current vs. barrier-free standards',
    icon: <FileText className="w-6 h-6" />
  },
  {
    id: 'shift_abc',
    name: 'Shift ABC Study',
    type: 'template',
    description: 'Performance comparison analysis between shifts (A, B, C performers)',
    icon: <Users className="w-6 h-6" />
  },
  {
    id: 'run_time_throughput',
    name: 'Run Time/Throughput Optimization Study',
    type: 'both',
    description: 'Asset performance optimization with detailed observation',
    icon: <Cog className="w-6 h-6" />
  },
  {
    id: 'manufacturing_observation',
    name: 'Manufacturing Observation Study',
    type: 'form',
    description: 'General manufacturing process observation and analysis',
    icon: <Eye className="w-6 h-6" />
  },
  {
    id: 'downtime_production',
    name: 'Downtime and Lost Production Study',
    type: 'template',
    description: 'Analysis of downtime reasons and recovery opportunities',
    icon: <AlertTriangle className="w-6 h-6" />
  },
  {
    id: 'capacity_utilization',
    name: 'Capacity Utilization Study',
    type: 'template',
    description: 'Equipment and area capacity utilization analysis',
    icon: <ChartLine className="w-6 h-6" />
  },
  {
    id: 'scrap_analysis',
    name: 'Scrap Analysis Study',
    type: 'template',
    description: 'Analysis of scrap, waste, and rework with recovery potential',
    icon: <FileText className="w-6 h-6" />
  }
];

const Dashboard: React.FC = () => {
  const handleStudyClick = (studyId: string) => {
    // Navigate to study detail page
    window.location.href = `/study/${studyId}`;
  };

  const handleFormClick = (studyId: string) => {
    window.location.href = `/form/${studyId}`;
  };

  const handleTemplateClick = (studyId: string) => {
    // Trigger template download
    window.location.href = `/template/${studyId}`;
  };

  const getBadgeColor = (type: string) => {
    switch (type) {
      case 'form': return 'bg-green-500 hover:bg-green-600';
      case 'template': return 'bg-blue-500 hover:bg-blue-600';
      case 'both': return 'bg-purple-500 hover:bg-purple-600';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h1 className="text-5xl font-bold mb-4 flex items-center">
                <Factory className="mr-4 w-12 h-12" />
                Manufacturing & Operations Study Center
              </h1>
              <p className="text-xl opacity-90">
                Comprehensive tools for conducting Stage 1 Assessment studies across 11 specialized 
                manufacturing and operations analysis areas. Built for Implementation Specialists and Engagement Managers.
              </p>
            </div>
            <div className="hidden lg:block">
              <div className="text-center">
                <ChartLine className="w-20 h-20 mx-auto mb-4 opacity-80" />
                <h5 className="text-lg font-semibold">Professional Analysis Tools</h5>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-blue-600" />
            <h5 className="text-lg font-semibold mb-2">Form-Based Studies</h5>
            <p className="text-gray-600">Direct input with guided forms for complex evaluations like SFM Matrix</p>
          </div>
          <div className="text-center">
            <Table className="w-16 h-16 mx-auto mb-4 text-blue-600" />
            <h5 className="text-lg font-semibold mb-2">Template-Driven Analysis</h5>
            <p className="text-gray-600">Download Excel templates, populate with data, upload for automated analysis</p>
          </div>
          <div className="text-center">
            <Layers className="w-16 h-16 mx-auto mb-4 text-blue-600" />
            <h5 className="text-lg font-semibold mb-2">Hybrid Approach</h5>
            <p className="text-gray-600">Combined form and template studies for comprehensive data collection</p>
          </div>
        </div>

        {/* Study Cards Grid */}
        <div className="grid lg:grid-cols-3 md:grid-cols-2 gap-6">
          {studies.map((study) => (
            <Card key={study.id} className="hover:shadow-lg transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center space-x-2">
                  {study.icon}
                  <CardTitle className="text-base font-semibold">{study.name}</CardTitle>
                </div>
                <Badge className={`${getBadgeColor(study.type)} text-white`}>
                  {study.type === 'form' && <><Edit className="w-3 h-3 mr-1" />Form</>}
                  {study.type === 'template' && <><Table className="w-3 h-3 mr-1" />Template</>}
                  {study.type === 'both' && <><Layers className="w-3 h-3 mr-1" />Both</>}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">{study.description}</p>

                <div className="space-y-2">
                  <Button 
                    onClick={() => handleStudyClick(study.id)}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    <ArrowRight className="w-4 h-4 mr-2" />
                    Start Study
                  </Button>

                  {/* Quick Actions */}
                  <div className="flex space-x-2">
                    {(study.type === 'form' || study.type === 'both') && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleFormClick(study.id)}
                        className="flex-1"
                      >
                        <Edit className="w-3 h-3 mr-1" />
                        Form
                      </Button>
                    )}
                    {(study.type === 'template' || study.type === 'both') && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleTemplateClick(study.id)}
                        className="flex-1"
                      >
                        <Download className="w-3 h-3 mr-1" />
                        Template
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Help Section */}
        <div className="mt-16">
          <Card className="bg-gray-50 border-gray-200">
            <CardContent className="p-8">
              <h5 className="text-xl font-semibold mb-6 flex items-center">
                <AlertTriangle className="w-6 h-6 mr-2 text-blue-600" />
                How to Use This System
              </h5>
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <h6 className="font-semibold text-green-600 mb-2 flex items-center">
                    <Edit className="w-4 h-4 mr-2" />
                    Form Studies
                  </h6>
                  <p className="text-sm text-gray-600">
                    Complete guided forms for studies like SFM Evaluation Matrix. These collect detailed 
                    qualitative and quantitative data through structured input.
                  </p>
                </div>
                <div>
                  <h6 className="font-semibold text-blue-600 mb-2 flex items-center">
                    <Table className="w-4 h-4 mr-2" />
                    Template Studies
                  </h6>
                  <p className="text-sm text-gray-600">
                    Download Excel templates, populate with your data, then upload for automated analysis 
                    and report generation. Perfect for data-heavy studies.
                  </p>
                </div>
                <div>
                  <h6 className="font-semibold text-purple-600 mb-2 flex items-center">
                    <Layers className="w-4 h-4 mr-2" />
                    Hybrid Studies
                  </h6>
                  <p className="text-sm text-gray-600">
                    Use both approaches - complete forms for context and upload templates for detailed data. 
                    Provides comprehensive analysis capabilities.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;