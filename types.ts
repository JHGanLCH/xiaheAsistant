
export enum AppSection {
  DASHBOARD = 'dashboard',
  DATA_CENTER = 'data_center',
  WORKFLOW = 'workflow',
  MESSAGES = 'messages',
  COLLABORATION = 'collaboration',
  AI_ASSISTANT = 'ai_assistant'
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  category: string;
  status: 'active' | 'inactive';
  formFields: FormField[];
  nodes: WorkflowNode[];
}

export interface FormField {
  id: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  required: boolean;
}

export interface WorkflowNode {
  id: string;
  label: string;
  type: 'start' | 'approve' | 'cc' | 'end';
  assignee?: string;
}

export interface ApprovalTask {
  id: string;
  title: string;
  initiator: string;
  startTime: string;
  status: 'pending' | 'approved' | 'rejected';
  templateId: string;
}

export interface Message {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
  isAi?: boolean;
}
