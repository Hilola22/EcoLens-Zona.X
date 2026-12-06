import {
  InspectionTask,
  InspectorProfile,
  InspectorTerritoryId,
  WorkflowNotification,
} from '../types/forest';
import {
  INSPECTOR_TERRITORIES,
  resolveInspectorTerritoryId,
} from '../services/territoryService';

export const DEFAULT_INSPECTORS: InspectorProfile[] = [
  {
    id: 'INSP-01',
    name: 'A. Karimov',
    roleTitle: 'Senior Forestry Inspector · Charvak & West Bostanlyk',
    assignedDistricts: ['bostanlyk'],
    territoryId: 'bostanlyk_charvak_west',
    territoryName: INSPECTOR_TERRITORIES.bostanlyk_charvak_west.sectorLabel,
    availability: 'available',
    phone: '+998 90 112 45 10',
    isDemo: true,
  },
  {
    id: 'INSP-02',
    name: 'D. Rakhimov',
    roleTitle: 'Mountain Ecology Ranger · Pskem & Ugam-Chatkal',
    assignedDistricts: ['bostanlyk'],
    territoryId: 'bostanlyk_pskem_alpine',
    territoryName: INSPECTOR_TERRITORIES.bostanlyk_pskem_alpine.sectorLabel,
    availability: 'field_duty',
    phone: '+998 90 341 78 22',
    isDemo: true,
  },
  {
    id: 'INSP-03',
    name: 'S. Tursunova',
    roleTitle: 'GIS Field Specialist · Chimgan & Aksakata',
    assignedDistricts: ['bostanlyk'],
    territoryId: 'bostanlyk_chimgan_south',
    territoryName: INSPECTOR_TERRITORIES.bostanlyk_chimgan_south.sectorLabel,
    availability: 'available',
    phone: '+998 93 508 19 04',
    isDemo: true,
  },
  {
    id: 'INSP-04',
    name: 'B. Mirzayev',
    roleTitle: 'District Forest Inspector · Jizzakh Region',
    assignedDistricts: ['zaamin'],
    territoryId: 'zaamin_sector',
    territoryName: INSPECTOR_TERRITORIES.zaamin_sector.sectorLabel,
    availability: 'available',
    phone: '+998 91 774 60 85',
    isDemo: true,
  },
];

export const DEFAULT_INSPECTION_TASKS: InspectionTask[] = [
  {
    id: 'TASK-2026-001',
    incidentId: 'FG-BST-2024-001',
    inspectorId: 'INSP-01',
    inspectorName: 'A. Karimov',
    district: 'Bostanlyk District',
    regionId: 'bostanlyk',
    territoryId: 'bostanlyk_charvak_west',
    coordinates: [41.6508, 70.051],
    areaHa: 4.8,
    lossYear: 2024,
    dataSource: 'Demo Sentinel-2 fixture (synthetic)',
    isDemo: true,
    priorityScore: 89.2,
    priorityCategory: 'high',
    deadline: '2026-12-10',
    instructions:
      'Inspect shoreline grading and road access off 4R12; verify cadastral boundary markers and photograph disturbed terrace.',
    stage: 'assigned',
    assignedAt: '2026-12-03 09:30',
  },
  {
    id: 'TASK-2026-002',
    incidentId: 'FG-BST-2022-004',
    inspectorId: 'INSP-03',
    inspectorName: 'S. Tursunova',
    district: 'Bostanlyk District',
    regionId: 'bostanlyk',
    territoryId: 'bostanlyk_chimgan_south',
    coordinates: [41.5845, 70.012],
    areaHa: 3.1,
    lossYear: 2022,
    dataSource: 'Demo Sentinel-2 fixture (synthetic)',
    isDemo: true,
    priorityScore: 54.4,
    priorityCategory: 'medium',
    deadline: '2026-12-01', // Intentionally overdue relative to 2026-12-05 for Task Monitoring visibility
    instructions:
      'Verify recreational earthworks boundary near Chimgan access road and check permit documentation.',
    stage: 'in_progress',
    assignedAt: '2026-11-24 11:00',
    acceptedAt: '2026-11-25 08:40',
    startedAt: '2026-11-28 10:15',
  },
  {
    id: 'TASK-2026-003',
    incidentId: 'FG-ZMN-2024-010',
    inspectorId: 'INSP-04',
    inspectorName: 'B. Mirzayev',
    district: 'Zaamin District',
    regionId: 'zaamin',
    territoryId: 'zaamin_sector',
    coordinates: [39.6735, 68.499],
    areaHa: 9.6,
    lossYear: 2024,
    dataSource: 'Demo Sentinel-2 fixture (synthetic)',
    isDemo: true,
    priorityScore: 91.5,
    priorityCategory: 'high',
    deadline: '2026-12-12',
    instructions:
      'Verify burn scar perimeter inside Zaamin National Nature Park and document juniper mortality extent.',
    stage: 'accepted',
    assignedAt: '2026-12-02 14:15',
    acceptedAt: '2026-12-03 08:10',
  },
  {
    id: 'TASK-2026-004',
    incidentId: 'FG-ZMN-2023-011',
    inspectorId: 'INSP-04',
    inspectorName: 'B. Mirzayev',
    district: 'Zaamin District',
    regionId: 'zaamin',
    territoryId: 'zaamin_sector',
    coordinates: [39.744, 68.4295],
    areaHa: 3.6,
    lossYear: 2023,
    dataSource: 'Demo Sentinel-2 fixture (synthetic)',
    isDemo: true,
    priorityScore: 68.3,
    priorityCategory: 'medium',
    deadline: '2026-12-08',
    instructions:
      'Assess road widening impact along Zaamin alpine corridor and measure cleared tree belt width.',
    stage: 'report_submitted',
    assignedAt: '2026-11-27 10:00',
    acceptedAt: '2026-11-27 15:20',
    startedAt: '2026-11-29 09:05',
    submittedAt: '2026-12-04 16:40',
    report: {
      outcome: 'verified_forest_loss',
      observedCause: 'possible_construction',
      findings:
        'Confirmed ~3.6 ha clearing along embankment widening corridor; exposed soil slope requires retaining stabilization.',
      environmentalRecommendation:
        'Install slope gabion stabilization and replant native juniper buffer strip along embankment shoulder.',
      visitedAt: '2026-12-04',
      fieldAreaEstimateHa: 3.6,
      photos: [],
      submittedBy: 'B. Mirzayev',
      submittedAt: '2026-12-04 16:40',
    },
  },
  {
    id: 'TASK-2026-005',
    incidentId: 'FG-BST-2023-002',
    inspectorId: 'INSP-02',
    inspectorName: 'D. Rakhimov',
    district: 'Bostanlyk District',
    regionId: 'bostanlyk',
    territoryId: 'bostanlyk_pskem_alpine',
    coordinates: [41.7875, 70.2165],
    areaHa: 14.2,
    lossYear: 2023,
    dataSource: 'Demo Sentinel-2 fixture (synthetic)',
    isDemo: true,
    priorityScore: 88.7,
    priorityCategory: 'high',
    deadline: '2026-11-20',
    instructions: 'Ground-truth Pskem burn scar and flag post-fire slope erosion risks.',
    stage: 'completed',
    assignedAt: '2026-11-10 09:00',
    acceptedAt: '2026-11-10 13:30',
    startedAt: '2026-11-12 08:00',
    submittedAt: '2026-11-14 17:15',
    reviewedAt: '2026-11-15 11:20',
    completedAt: '2026-11-15 11:20',
    reviewComment: 'Report verified and archived; erosion mitigation notice sent to district office.',
    report: {
      outcome: 'verified_forest_loss',
      observedCause: 'possible_wildfire',
      findings: 'Wildfire damage confirmed across 14.2 ha steep Pskem slope; natural regeneration sparse.',
      environmentalRecommendation:
        'Restrict livestock grazing on steep Pskem terrace for 24 months before autumn wild almond seeding.',
      visitedAt: '2026-11-12',
      fieldAreaEstimateHa: 14.2,
      photos: [],
      submittedBy: 'D. Rakhimov',
      submittedAt: '2026-11-14 17:15',
    },
  },
];

export const DEFAULT_WORKFLOW_NOTIFICATIONS: WorkflowNotification[] = [
  {
    id: 'NOTIF-01',
    targetRole: 'inspector',
    targetInspectorId: 'INSP-01',
    taskId: 'TASK-2026-001',
    incidentId: 'FG-BST-2024-001',
    title: 'New High-Priority Assignment',
    message: 'Assigned FG-BST-2024-001 (Charvak Sector · Deadline 2026-12-10).',
    createdAt: '2026-12-03 09:30',
    read: false,
  },
  {
    id: 'NOTIF-02',
    targetRole: 'government',
    taskId: 'TASK-2026-004',
    incidentId: 'FG-ZMN-2023-011',
    title: 'Inspection Report Submitted',
    message: 'B. Mirzayev submitted field report for FG-ZMN-2023-011 awaiting review.',
    createdAt: '2026-12-04 16:40',
    read: false,
  },
];

export interface InspectorRecommendation {
  inspector: InspectorProfile;
  score: number;
  activeWorkload: number;
  completedCount: number;
  districtMatch: boolean;
  territoryMatch: boolean;
  reasons: string[];
}

/**
 * Smart Assignment recommendation scorer:
 * ranks inspectors by territory sector match, district coverage, availability, and active workload.
 */
export function recommendInspectors(
  inspectors: InspectorProfile[],
  tasks: InspectionTask[],
  regionId: string,
  targetTerritoryId?: InspectorTerritoryId
): InspectorRecommendation[] {
  const activeStages = new Set(['assigned', 'accepted', 'in_progress', 'revision_required']);

  return inspectors
    .map((insp) => {
      const inspTasks = tasks.filter((t) => t.inspectorId === insp.id);
      const activeWorkload = inspTasks.filter((t) => activeStages.has(t.stage)).length;
      const completedCount = inspTasks.filter(
        (t) => t.stage === 'completed' || t.stage === 'approved'
      ).length;
      const districtMatch =
        regionId === 'all' ||
        insp.assignedDistricts.includes(regionId as 'bostanlyk' | 'zaamin');
      const inspTerritoryId = resolveInspectorTerritoryId(insp);
      const territoryMatch = Boolean(targetTerritoryId && inspTerritoryId === targetTerritoryId);

      let score = 0;
      const reasons: string[] = [];

      if (territoryMatch) {
        score += 35;
        reasons.push('Assigned sector');
      }

      if (districtMatch) {
        score += 45;
        reasons.push('Covers district');
      } else {
        reasons.push('Cross-district backup');
      }

      if (insp.availability === 'available') {
        score += 35;
        reasons.push('Available');
      } else if (insp.availability === 'field_duty') {
        score += 20;
        reasons.push('On field duty');
      } else if (insp.availability === 'busy') {
        score += 10;
        reasons.push('Busy');
      } else {
        score -= 30;
        reasons.push('Off duty');
      }

      const workloadPenalty = Math.min(30, activeWorkload * 10);
      score += 20 - workloadPenalty;
      reasons.push(`${activeWorkload} active task${activeWorkload === 1 ? '' : 's'}`);

      return {
        inspector: insp,
        score,
        activeWorkload,
        completedCount,
        districtMatch,
        territoryMatch,
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function isTaskOverdue(task: InspectionTask): boolean {
  if (task.stage === 'completed' || task.stage === 'approved') return false;
  const today = new Date().toISOString().slice(0, 10);
  return task.deadline < today;
}
