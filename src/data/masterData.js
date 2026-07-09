export const departments = [
  'Production',
  'Engineering - Maintenance',
  'Engineering - Mold',
  'QC',
  'R&T',
  'Stores - RM',
  'Stores - FG',
  'Mold',
  'Maintenance',
  'Stores',
  'Engineering',
  'HR / Admin',
  'Security',
  'Environment',
  'Other'
];

export const locations = [
  'Main Site',
  'Production Floor',
  'Warehouse',
  'Maintenance Workshop',
  'Mold Area',
  'QC Lab',
  'Yard',
  'Office',
  'Other'
];

export const shifts = ['Day', 'Night', 'A', 'B', 'General', 'Other'];

export const incidentCategories = [
  'Workplace Injury',
  'Near Miss',
  'Unsafe Condition',
  'Property Damage',
  'Environmental Incident',
  'Fire / Emergency',
  'Occupational Illness'
];

export const recordabilities = ['Non-recordable', 'Recordable', 'Reportable', 'Near Miss Only', 'First Aid Only'];

export const accidentTypes = [
  'First Aid',
  'Medical Treatment',
  'Lost Time Injury',
  'Restricted Work Case',
  'Reportable Injury',
  'Near Miss',
  'Unsafe Condition',
  'Property Damage'
];

export const injuryTypes = [
  'Cut / Laceration',
  'Burn',
  'Sprain / Strain',
  'Fracture',
  'Chemical Exposure',
  'Eye Injury',
  'Bruise / Contusion',
  'Crush Injury',
  'Electric Shock',
  'Not Applicable',
  'Other'
];

export const bodyParts = [
  'Hand',
  'Finger',
  'Eye',
  'Arm',
  'Leg',
  'Foot',
  'Back',
  'Head',
  'Face',
  'Multiple',
  'Not Applicable'
];

export const treatmentLevels = ['First Aid', 'Medical Treatment', 'Hospitalized', 'No Treatment', 'Not Applicable'];

export const rootCauseCategories = [
  'Unsafe Act',
  'PPE Non-compliance',
  'Unsafe Condition',
  'Machine / Equipment Fault',
  'Poor Supervision',
  'Lack of Training',
  'Poor Housekeeping',
  'Procedure Not Followed',
  'Tool / Material Issue',
  'Engineering Control Improvement Required',
  'Administrative Control Failure',
  'Other'
];

export const rootCauseSubCategories = [
  'Not wearing PPE',
  'Bypassing safety device',
  'Poor machine guarding',
  'Slip / trip hazard',
  'Manual handling issue',
  'Lack of SOP',
  'SOP not followed',
  'Inadequate training',
  'Inadequate supervision',
  'Defective tool',
  'Housekeeping issue',
  'Other'
];

export const caStatuses = ['Open', 'In Progress', 'Completed', 'Verified', 'Overdue', 'Cancelled'];
export const verificationStatuses = ['Pending', 'Verified', 'Rejected', 'Not Required'];
export const actionPriorities = ['Low', 'Medium', 'High', 'Critical'];

export const severityOptions = [
  { value: '1', label: '1 - Low / First Aid' },
  { value: '2', label: '2 - Minor / Medical Treatment' },
  { value: '3', label: '3 - Moderate / Lost Time' },
  { value: '4', label: '4 - Major / Serious Injury' },
  { value: '5', label: '5 - Critical / Fatality Potential' }
];

export const likelihoodOptions = [
  { value: '1', label: '1 - Rare' },
  { value: '2', label: '2 - Unlikely' },
  { value: '3', label: '3 - Possible' },
  { value: '4', label: '4 - Likely' },
  { value: '5', label: '5 - Almost Certain' }
];

export const trainingCategories = [
  'Safety Induction',
  'Emergency Response',
  'Fire Safety',
  'Chemical Handling',
  'Machine Safety',
  'PPE Training',
  'Environmental Awareness',
  'Toolbox Talk',
  'Legal / Compliance',
  'ESG Awareness',
  'Other'
];

export const trainingTypes = ['Classroom', 'Practical', 'Toolbox Talk', 'Drill', 'On-the-job', 'External Training', 'Online'];
export const effectivenessStatuses = ['Pending', 'Completed', 'Not Required', 'Failed / Retraining Required'];
export const attendanceStatuses = ['Completed', 'Pending Evidence', 'Partial Attendance', 'Cancelled'];

export const esgCategories = ['Environmental', 'Social', 'Governance', 'Safety'];

export const esgMetricNames = [
  'GHG Emission',
  'Energy Consumption',
  'Water Consumption',
  'Scrapped Flash Waste Reduction',
  'Waste Recycling',
  'Hazardous Waste',
  'Noise Level - Day',
  'Noise Level - Night',
  'Total Fatalities',
  'Total Recordable Cases',
  'Lost Time Injury Frequency Rate',
  'Training Hours',
  'Employee Concerns',
  'Improvement Suggestions',
  'Compliance Findings'
];

export const units = ['Count', 'Hours', 'LKR', '%', 'MT', 'kg', 'Ton', 'kWh', 'm³', 'CO2e / tyre MT', 'tCO2e', 'dB', 'Rate', 'No. of concerns'];
export const periods = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Q1', 'Q2', 'Q3', 'Q4', 'Annual'];

export const userRoles = ['Admin', 'HSE Officer', 'Manager', 'Viewer'];
