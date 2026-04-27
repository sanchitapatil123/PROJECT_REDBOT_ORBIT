export const getBackendURL = () => {
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    const port = '5000';
    
    // If we are on localhost, use localhost:5000
    // If we are on a different host (like a VM or local IP), use that host's port 5000
    return `${protocol}//${hostname}:${port}`;
};

export const SOCKET_URL = getBackendURL();
export const API_BASE = `${SOCKET_URL}/api`;
