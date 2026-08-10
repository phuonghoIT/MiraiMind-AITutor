'use client';

import { useState } from 'react';

interface Message {
    id: number;
    role: 'user' | 'assistant';
    content: string;
    created_at: string;
    conversation_id: number;
}

interface Conversation {
    id: number;
    title: string;
    created_at: string;
    updated_at: string;
}

export default function ChatPage() {

    // ---- STATE ---- // 
    // State: Saving messages list
    const [messages, setMessages] = useState<Message[]>([
        {
            id: 1,
            role: 'assistant',
            content: 'Hello! How can I assist you today?',
            created_at: new Date().toISOString(),
            conversation_id: 1
        }
    ]);

    // State: Saving input value
    const [inputValue, setInputValue] = useState('');

    // ---- HANDLERS ---- //
    // Handler: Sending a message
    const handleSendMessage = () => {
        if (inputValue.trim() === '') return;   // Prevent sending empty messages

        const newMessage: Message = {
            id: Date.now(),  // Using timestamp as a unique ID
            role: 'user',
            content: inputValue,
            created_at: new Date().toISOString(),
            conversation_id: 1
        }

        setMessages((prevMessages) => [...prevMessages, newMessage]);
        setInputValue('');  // Clear input after sending

        setTimeout(() => {
            const assistantMessage: Message = {
                id: Date.now() + 1,  // Unique ID for assistant message
                role: 'assistant',
                content: 'This is a simulated response from the assistant.',
                created_at: new Date().toISOString(),
                conversation_id: 1
            };
            setMessages((prevMessages) => [...prevMessages, assistantMessage]);
        }, 1000);  // Simulate a delay for the assistant's response 
    };

    // ---- RENDER ---- //
    return (
        <div className="flex h-screen w-full bg-state-950 text-slate-100 overflow-hidden font-sans">
            <div className = "">

            </div>
        </div>
    );


}