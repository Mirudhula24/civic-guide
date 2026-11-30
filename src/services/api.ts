import axios from 'axios';
import type { Scheme } from '@/data/schemes';

const MOCK_MODE = false;

const API_BASE_URL = 'https://bp74qgqrcl.execute-api.ap-south-1.amazonaws.com/ai';
const LAMBDA_BASE_URL = 'https://bp74qgqrcl.execute-api.ap-south-1.amazonaws.com';

export interface ChatMessage {
    text: string;
    isUser: boolean;
    timestamp: string;
}

export interface AskAIResponse {
    response: string;
    // Add other expected fields from backend here
    [key: string]: any;
}

/** DynamoDB user item returned by GET /register */
export interface UserProfile {
    userId: string;
    phone: string;
    name: string;
    language?: string;
}

/** Body returned by POST /register */
export interface RegisterResponse {
    message: string;
    userId: string;
}

/** Request body for POST /applications */
export interface CreateApplicationPayload {
    userId: string;
    schemeId: string;
    schemeName: string;
}

/** Body returned by POST /applications */
export interface CreateApplicationResponse {
    message: string;
    id: string;
}

export const ApiService = {
    /**
     * Send a message to the AI
     */
    postAskAI: async (message: string, language: string = 'en', userId?: string): Promise<AskAIResponse> => {
        if (MOCK_MODE) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve({
                        response: "Here are some schemes available for farmers: 1. PM-KISAN - ₹6000/year direct benefit transfer to farmer families. 2. Pradhan Mantri Fasal Bima Yojana - crop insurance covering natural calamities. 3. Kisan Credit Card - low interest credit up to ₹3 lakh for farming needs. 4. PM Krishi Sinchai Yojana - irrigation support scheme. Would you like details on any of these?"
                    });
                }, 1500);
            });
        }

        try {
            const response = await fetch(`${API_BASE_URL}/ask-ai`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ prompt: message })
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(`HTTP error! status: ${response.status}. Response: ${text}`);
            }

            const data = await response.json();

            // Extract the response text
            let extractedText = '';
            if (data && typeof data === 'object') {
                extractedText = data.reply || data.response || data.text || data.answer || JSON.stringify(data);
            } else {
                extractedText = String(data);
            }

            return { response: extractedText };
        } catch (error) {
            console.error('Error calling /ask-ai:', error);
            throw error;
        }
    },

    /**
     * Look up an existing user by phone (GET /register?phone=...).
     * Returns null only for Lambda's explicit not-found response:
     * HTTP 404 with body {"message": "User not found"}.
     */
    lookupUserByPhone: async (phone: string): Promise<UserProfile | null> => {
        try {
            const response = await axios.get<UserProfile>(`${LAMBDA_BASE_URL}/register`, {
                params: { phone },
            });
            return response.data;
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 404) {
                const raw = error.response.data;
                let message: unknown;
                if (typeof raw === 'string') {
                    try {
                        message = JSON.parse(raw)?.message;
                    } catch {
                        message = undefined;
                    }
                } else if (raw && typeof raw === 'object') {
                    message = (raw as { message?: unknown }).message;
                }

                if (message === 'User not found') {
                    return null;
                }

                throw new Error(
                    'Unexpected 404 from GET /register; refusing to treat as a missing user.'
                );
            }
            console.error('Error calling GET /register:', error);
            throw error;
        }
    },

    /**
     * Register a new user (POST /register)
     */
    registerUser: async (phone: string, name: string, language: string): Promise<RegisterResponse> => {
        try {
            const response = await axios.post<RegisterResponse>(`${LAMBDA_BASE_URL}/register`, {
                phone,
                name,
                language,
            });
            return response.data;
        } catch (error) {
            console.error('Error calling /register:', error);
            throw error;
        }
    },

    /**
     * Fetch the live scheme catalogue (GET /schemes).
     */
    getSchemes: async (): Promise<Scheme[]> => {
        try {
            const response = await axios.get(`${LAMBDA_BASE_URL}/schemes`);
            if (!Array.isArray(response.data)) {
                throw new Error(
                    'Malformed GET /schemes response: expected a JSON array of schemes.'
                );
            }
            return response.data as Scheme[];
        } catch (error) {
            console.error('Error fetching schemes:', error);
            if (axios.isAxiosError(error)) {
                const status = error.response?.status;
                throw new Error(
                    status
                        ? `GET /schemes failed with status ${status}.`
                        : 'GET /schemes failed due to a network or unexpected error.'
                );
            }
            throw error;
        }
    },

    /**
     * Get applications for a user
     */
    getApplications: async (userId: string): Promise<any[]> => {
        try {
            const normalizedUserId = userId.startsWith('USER#') ? userId : `USER#${userId}`;
            const response = await axios.get(`${LAMBDA_BASE_URL}/applications`, {
                params: {
                    userId: normalizedUserId,
                },
            });
            if (!Array.isArray(response.data)) {
                throw new Error(
                    'Malformed GET /applications response: expected a JSON array of applications.'
                );
            }
            return response.data;
        } catch (error) {
            console.error('Error fetching applications:', error);
            throw error;
        }
    },

    /**
     * Create an application-tracking record (POST /applications).
     * Sends userId exactly as provided — does not add or strip USER#.
     */
    createApplication: async (
        payload: CreateApplicationPayload
    ): Promise<CreateApplicationResponse> => {
        try {
            const response = await axios.post(`${LAMBDA_BASE_URL}/applications`, payload);
            const data = response.data;

            if (
                !data ||
                typeof data !== 'object' ||
                typeof data.message !== 'string' ||
                typeof data.id !== 'string'
            ) {
                throw new Error(
                    'Malformed POST /applications response: expected { message: string, id: string }.'
                );
            }

            return { message: data.message, id: data.id };
        } catch (error) {
            console.error('Error calling POST /applications:', error);
            if (axios.isAxiosError(error)) {
                const status = error.response?.status;
                throw new Error(
                    status
                        ? `POST /applications failed with status ${status}.`
                        : 'POST /applications failed due to a network or unexpected error.'
                );
            }
            throw error;
        }
    },
};
