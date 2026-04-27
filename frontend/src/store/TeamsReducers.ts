export type Role = 'admin' | 'team_leader' | 'senior' | 'junior' | 'intern';

export interface User {
    id: string | number;
    name: string;
    initials: string;
    role: Role;
    color: string;
    online: boolean;
}

export interface Message {
    id: string | number;
    senderId: string | number;
    senderName?: string;
    senderAvatar?: string;
    recipientId?: string | number;
    teamId?: string | number;
    content: string;
    type: 'text' | 'image' | 'file' | 'video';
    attachment?: { name: string; url: string };
    saved: boolean;
    createdAt: number; // Unix timestamp
}

export interface Team {
    id: string | number;
    name: string;
    description: string;
    members: (string | number)[]; // User IDs
    color: string;
}

export interface Phase {
    id: string | number;
    name: string;
    desc: string;
    assigneeIds: (string | number)[];
    start: string;
    end: string;
    status: 'done' | 'active' | 'pending';
}

export interface Project {
    id: string | number;
    title: string;
    description: string;
    teamId: string | number;
    startDate: string;
    endDate: string;
    phases: Phase[];
    memberIds?: (string | number)[]; // New field for project members
}

// Actions
export type TeamsAction =
    | { type: 'SET_MESSAGES'; chatId: string | number; messages: Message[] }
    | { type: 'ADD_MESSAGE'; chatId: string | number; message: Message }
    | { type: 'TOGGLE_SAVE'; messageId: string | number }
    | { type: 'SET_TEAMS'; teams: Team[] }
    | { type: 'ADD_TEAM'; team: Team }
    | { type: 'SET_PROJECTS'; projects: Project[] }
    | { type: 'ADD_PROJECT'; project: Project }
    | { type: 'TOGGLE_PHASE'; projectId: string | number; phaseId: string | number };

// Initial Mock Data
export const mockUsers: User[] = [
    { id: 'u1', name: 'James Wilson', initials: 'JW', role: 'admin', color: '#C8102E', online: true },
    { id: 'u2', name: 'Sarah Chen', initials: 'SC', role: 'team_leader', color: '#0078D4', online: true },
    { id: 'u3', name: 'Mike Ross', initials: 'MR', role: 'senior', color: '#2B579A', online: false },
    { id: 'u4', name: 'Elena Rodriguez', initials: 'ER', role: 'junior', color: '#107C10', online: true },
    { id: 'u5', name: 'David Kim', initials: 'DK', role: 'intern', color: '#D83B01', online: true },
];

export const initialMessages: Record<string, Message[]> = {
    'u2': [
        { id: 'm1', senderId: 'u2', content: 'Hey James, did you review the Q3 roadmap?', type: 'text', saved: false, createdAt: Date.now() - 3600000 },
        { id: 'm2', senderId: 'u1', content: 'Yes, looking good. Just need to finalize the Budget phase.', type: 'text', saved: true, createdAt: Date.now() - 3000000 },
    ],
    't1': [
        { id: 'm3', senderId: 'u2', content: 'Team, let\'s sync on the new design system.', type: 'text', saved: false, createdAt: Date.now() - 7200000 },
        { id: 'm4', senderId: 'u4', content: 'Sure thing, I have some initial sketches ready.', type: 'text', saved: false, createdAt: Date.now() - 7000000 },
    ]
};

export const initialTeams: Team[] = [
    { id: 't1', name: 'Product Design', description: 'Core product and UI/UX team', members: ['u1', 'u2', 'u4'], color: '#C8102E' },
    { id: 't2', name: 'Engineering Main', description: 'Platform stability and backend', members: ['u1', 'u3', 'u5'], color: '#1B1F3B' },
];

export const initialProjects: Project[] = [
    {
        id: 'p1',
        title: 'Project Aurora',
        description: 'Next-gen enterprise mobility platform',
        teamId: 't1',
        startDate: 'Jan 2026',
        endDate: 'Dec 2026',
        phases: [
            { id: 'ph1', name: 'Discovery', desc: 'User interviews and market research', assigneeIds: ['u2'], start: 'Jan W1', end: 'Feb W2', status: 'done' },
            { id: 'ph2', name: 'UI Prototype', desc: 'High-fidelity mockups in Figma', assigneeIds: ['u4'], start: 'Feb W3', end: 'Apr W1', status: 'active' },
            { id: 'ph3', name: 'Core Engine', desc: 'Backend infrastructure and API design', assigneeIds: ['u1'], start: 'Apr W2', end: 'Jun W4', status: 'pending' },
        ]
    }
];

// Reducers
export const messagesReducer = (state: Record<string | number, Message[]>, action: TeamsAction): Record<string | number, Message[]> => {
    switch (action.type) {
        case 'SET_MESSAGES':
            return {
                ...state,
                [action.chatId]: action.messages
            };
        case 'ADD_MESSAGE':
            const currentMsgs = state[action.chatId] || [];
            if (currentMsgs.some(m => m.id === action.message.id)) return state; // Avoid duplicates
            return {
                ...state,
                [action.chatId]: [...currentMsgs, action.message]
            };
        case 'TOGGLE_SAVE':
            const newState = { ...state };
            Object.keys(newState).forEach(chatId => {
                newState[chatId] = newState[chatId].map(m => 
                    m.id === action.messageId ? { ...m, saved: !m.saved } : m
                );
            });
            return newState;
        default: return state;
    }
};

export const teamsReducer = (state: Team[], action: TeamsAction): Team[] => {
    switch (action.type) {
        case 'SET_TEAMS': return action.teams;
        case 'ADD_TEAM': 
            if (state.some(t => t.id === action.team.id)) return state;
            return [...state, action.team];
        default: return state;
    }
};

export const projectsReducer = (state: Project[], action: TeamsAction): Project[] => {
    switch (action.type) {
        case 'SET_PROJECTS': return action.projects;
        case 'ADD_PROJECT': return [...state, action.project];
        case 'TOGGLE_PHASE':
            return state.map(p => p.id === action.projectId ? {
                ...p,
                phases: p.phases.map(ph => ph.id === action.phaseId ? {
                    ...ph,
                    status: ph.status === 'done' ? 'pending' : 'done'
                } : ph)
            } : p);
        default: return state;
    }
};
