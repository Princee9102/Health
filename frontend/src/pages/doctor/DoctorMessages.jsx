import React, { useState, useEffect } from 'react';
import { messagesAPI, doctorAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';

const DoctorMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePatientId, setActivePatientId] = useState('');
  const [replyText, setReplyText] = useState('');
  const [patientsList, setPatientsList] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [msgRes, patientRes] = await Promise.all([
        messagesAPI.get(),
        doctorAPI.getPatients()
      ]);
      
      const msgList = msgRes.data.data;
      setMessages(msgList);

      // Merge with the doctor's actual patients list
      const actualPatients = patientRes.data.data;
      const combined = [...actualPatients];
      
      // Add any patient from messages that isn't already in the doctor's patients list
      msgList.forEach(m => {
        if (!combined.some(p => p.id === m.patientId)) {
          combined.push({
            id: m.patientId,
            name: m.patientName || 'Patient',
            email: m.patientEmail || 'N/A',
            phone: 'N/A'
          });
        }
      });

      setPatientsList(combined);
      
      // Auto select first patient if available
      if (combined.length > 0) {
        setActivePatientId(combined[0].id);
      }
    } catch (error) {
      console.error('Error fetching messaging data:', error);
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const activePatient = patientsList.find(p => p.id === activePatientId);
  const activeConversation = messages
    .filter(m => m.patientId === activePatientId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // Oldest first for chat flow

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activePatientId || !replyText.trim()) return;

    try {
      const response = await messagesAPI.send(activePatientId, replyText.trim());
      setReplyText('');
      
      // Manually append new message to state for instant UI update
      const newMsg = response.data.data;
      setMessages(prev => [
        {
          ...newMsg,
          patientName: activePatient?.name || 'Patient',
          patientEmail: activePatient?.email || 'N/A',
        },
        ...prev
      ]);
      toast.success('Message sent');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Patient Messages</h1>
          <p className="text-gray-600 mt-1">Communicate directly with your patients and answer queries.</p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : patientsList.length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-12 text-center max-w-xl mx-auto">
            <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-indigo-600 text-3xl font-semibold">✉️</span>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No conversations yet</h3>
            <p className="text-gray-500 text-sm">
              Your patient messages will appear here once you send them notifications or when they message you.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[550px] border border-gray-100">
            {/* Patients List Sidebar */}
            <div className="border-r border-gray-100 bg-gray-50/50">
              <div className="p-4 border-b border-gray-100 bg-white">
                <h2 className="font-semibold text-gray-900 text-sm">Conversations</h2>
              </div>
              <div className="divide-y divide-gray-100 overflow-y-auto max-h-[500px]">
                {patientsList.map((patient) => {
                  const isActive = patient.id === activePatientId;
                  const lastMsg = messages.find(m => m.patientId === patient.id);
                  return (
                    <button
                      key={patient.id}
                      onClick={() => setActivePatientId(patient.id)}
                      className={`w-full text-left p-4 flex items-center gap-3 transition-colors ${
                        isActive ? 'bg-indigo-50/60 border-l-4 border-indigo-600' : 'hover:bg-gray-100/50'
                      }`}
                    >
                      <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-indigo-700 font-bold">{patient.name.charAt(0)}</span>
                      </div>
                      <div className="flex-grow min-w-0">
                        <p className="font-medium text-gray-900 text-sm truncate">{patient.name}</p>
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {lastMsg ? lastMsg.message : patient.email}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chat Pane */}
            <div className="md:col-span-2 flex flex-col justify-between bg-white">
              {activePatient ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/30">
                    <div>
                      <h3 className="font-semibold text-gray-900 text-sm">Dr. Consultation chat with {activePatient.name}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{activePatient.email} • {activePatient.phone}</p>
                    </div>
                  </div>

                  {/* Chat Messages Log */}
                  <div className="flex-grow p-6 overflow-y-auto max-h-[380px] space-y-4 bg-gray-50/20">
                    {activeConversation.length === 0 ? (
                      <div className="text-center py-20 text-gray-400 text-sm">
                        No messages exchanged with this patient yet. Start the conversation below.
                      </div>
                    ) : (
                      activeConversation.map((msg) => {
                        const isDoc = msg.sender === 'doctor';
                        return (
                          <div 
                            key={msg.id}
                            className={`p-3.5 rounded-xl max-w-[75%] text-sm shadow-sm transition-all ${
                              isDoc
                                ? 'bg-indigo-600 text-white ml-auto rounded-tr-none'
                                : 'bg-gray-100 text-gray-800 mr-auto rounded-tl-none border border-gray-200'
                            }`}
                          >
                            <div className="flex justify-between items-center gap-4 mb-1">
                              <span className={`font-semibold text-xs ${isDoc ? 'text-indigo-200' : 'text-gray-500'}`}>
                                {isDoc ? 'You (Doctor)' : activePatient.name}
                              </span>
                              <span className={`text-[10px] ${isDoc ? 'text-indigo-300' : 'text-gray-400'}`}>
                                {msg.createdAt ? format(parseISO(msg.createdAt), 'MMM d, h:mm a') : ''}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Chat Input */}
                  <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-100 bg-white flex gap-3">
                    <textarea
                      placeholder={`Type a reply to ${activePatient.name}...`}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      required
                      rows={2}
                      className="flex-grow px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent bg-white shadow-sm resize-none"
                    />
                    <button
                      type="submit"
                      className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition-all self-end shadow"
                    >
                      Send Message
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex justify-center items-center flex-grow py-20 text-gray-400">
                  Select a patient to start messaging
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorMessages;
