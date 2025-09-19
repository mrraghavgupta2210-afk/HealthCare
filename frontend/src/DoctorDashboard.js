import React, { useEffect, useState, useContext, useRef, useCallback } from "react";
import { AuthContext } from "./App";
import io from "socket.io-client";
import { FiLogOut, FiSend, FiPaperclip, FiCheckCircle, FiXCircle, FiInfo } from "react-icons/fi";

const socket = io("http://localhost:8000");

export default function DoctorDashboard() {
  const { auth, setAuth } = useContext(AuthContext);
  const [appointments, setAppointments] = useState([]);
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const chatEndRef = useRef(null);

  const getAuthHeader = useCallback(() => {
    if (!auth) return null;
    const headers = new Headers();
    headers.append("Authorization", "Basic " + btoa(auth.username + ":" + "anypassword"));
    return headers;
  }, [auth]);

  const fetchDoctorData = useCallback(async () => {
    const headers = getAuthHeader();
    if (!headers) return;
    try {
      const res = await fetch("http://localhost:8000/doctor-data", { headers });
      if (!res.ok) throw new Error("Failed to fetch doctor data");
      const data = await res.json();
      setAppointments(data.appointments);
    } catch (err) {
      console.error(err);
    }
  }, [getAuthHeader]);

  useEffect(() => {
    fetchDoctorData();
  }, [fetchDoctorData]);

  useEffect(() => {
    if (selectedAppt) {
      socket.emit("join_room", selectedAppt.id);
      socket.on("chat_history", (history) => setMessages(history));
      socket.on("receive_message", (message) => setMessages((prev) => [...prev, message]));
    }
    return () => {
      if (selectedAppt) {
        socket.off("chat_history");
        socket.off("receive_message");
      }
    };
  }, [selectedAppt]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim() && selectedAppt) {
      socket.emit("send_message", {
        appointmentId: selectedAppt.id,
        message: newMessage,
        senderName: auth.name || "Doctor",
        senderRole: "doctor",
      });
      setNewMessage("");
    }
  };

  const handleStatusChange = async (status) => {
    if (!selectedAppt) return;
    const headers = getAuthHeader();
    headers.append("Content-Type", "application/json");
    try {
      const res = await fetch(`http://localhost:8000/appointments/${selectedAppt.id}/status`, {
        method: "POST",
        headers,
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      const updatedAppt = { ...selectedAppt, status };
      setSelectedAppt(updatedAppt);
      setAppointments((prev) => prev.map((a) => (a.id === selectedAppt.id ? updatedAppt : a)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Doctor Dashboard</h1>
          <button
            onClick={() => setAuth(null)}
            className="flex items-center space-x-2 px-4 py-2 rounded-md text-sm text-gray-600 bg-gray-100 hover:bg-gray-200"
          >
            <FiLogOut />
            <span>Logout</span>
          </button>
        </div>
      </header>
      <main className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white rounded-xl shadow-md p-4 space-y-3 h-fit">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Appointments</h2>
          {appointments.map((appt) => (
            <div
              key={appt.id}
              onClick={() => setSelectedAppt(appt)}
              className={`p-3 rounded-lg cursor-pointer ${
                selectedAppt?.id === appt.id ? "bg-blue-100 border-blue-500 border-2" : "bg-gray-50 hover:bg-gray-100"
              }`}
            >
              <p className="font-bold">{appt.patient_name}</p>
              <span
                className={`text-xs px-2 py-1 rounded-full ${
                  appt.status === "pending"
                    ? "bg-yellow-200 text-yellow-800"
                    : appt.status === "accepted"
                    ? "bg-green-200 text-green-800"
                    : "bg-red-200 text-red-800"
                }`}
              >
                {appt.status}
              </span>
            </div>
          ))}
        </div>
        <div className="lg:col-span-2 bg-white rounded-xl shadow-md p-6">
          {selectedAppt ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 h-full">
              {/* Left side: Patient Info & Documents */}
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-gray-800">Consultation with {selectedAppt.patient_name}</h2>
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h3 className="font-bold text-lg mb-2">Patient Submitted Information</h3>
                  <div className="space-y-1 text-sm">
                    {selectedAppt.request_form ? (
                      <>
                        <p><strong>Reason:</strong> {selectedAppt.request_form.reason}</p>
                        <p><strong>Symptoms:</strong> {selectedAppt.request_form.symptoms}</p>
                        <p><strong>History:</strong> {selectedAppt.request_form.medical_history}</p>
                        <p><strong>Medications:</strong> {selectedAppt.request_form.medications}</p>
                        <p><strong>Allergies:</strong> {selectedAppt.request_form.allergies}</p>
                      </>
                    ) : (
                      <p>Patient information not available.</p>
                    )}
                  </div>
                </div>
                {selectedAppt.document_path && (
                  <div className="bg-gray-50 p-4 rounded-lg border">
                    <h3 className="font-bold text-lg mb-2">Uploaded Document</h3>
                    <a
                      href={`http://localhost:8000${selectedAppt.document_path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center space-x-2"
                    >
                      <FiPaperclip /> <span>{selectedAppt.document_name}</span>
                    </a>
                  </div>
                )}
                <div className="flex space-x-2 pt-4">
                  <button
                    onClick={() => handleStatusChange("accepted")}
                    className="flex items-center space-x-2 bg-green-500 text-white px-4 py-2 rounded-lg text-sm"
                  >
                    <FiCheckCircle />
                    <span>Accept</span>
                  </button>
                  <button
                    onClick={() => handleStatusChange("rejected")}
                    className="flex items-center space-x-2 bg-red-500 text-white px-4 py-2 rounded-lg text-sm"
                  >
                    <FiXCircle />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
              {/* Right side: Chat */}
              <div className="flex flex-col h-[75vh]">
                <h3 className="font-bold text-lg mb-2">Live Chat</h3>
                <div className="flex-grow border rounded-lg p-3 overflow-y-auto mb-2 space-y-3 bg-gray-50">
                  {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === "doctor" ? "justify-end" : "justify-start"}`}>
                      <div className={`p-3 rounded-lg max-w-xs ${msg.role === "doctor" ? "bg-blue-500 text-white" : "bg-gray-200"}`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={handleSendMessage} className="flex space-x-2">
                  <input
                    type="text"
