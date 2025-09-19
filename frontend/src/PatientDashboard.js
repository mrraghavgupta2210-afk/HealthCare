import React, { useContext, useEffect, useState, useRef, useCallback } from "react";
import { AuthContext } from "./App";
import io from "socket.io-client";
import { FiLogOut, FiSend, FiUploadCloud, FiMessageSquare } from "react-icons/fi";

const socket = io("http://localhost:8000");

export default function PatientDashboard() {
  const { auth, setAuth } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState("new_request");
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [formState, setFormState] = useState({
    reason: "",
    symptoms: "",
    medical_history: "",
    medications: "",
    allergies: "",
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedApptForChat, setSelectedApptForChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const chatEndRef = useRef(null);

  const getAuthHeader = useCallback(() => {
    if (!auth) return null;
    const headers = new Headers();
    headers.append("Authorization", "Basic " + btoa(auth.username + ":" + "anypassword"));
    return headers;
  }, [auth]);

  const fetchPatientData = useCallback(async () => {
    const headers = getAuthHeader();
    if (!headers) return;
    try {
      const [doctorsRes, apptsRes] = await Promise.all([
        fetch("http://localhost:8000/doctors"),
        fetch("http://localhost:8000/patient-data", { headers }),
      ]);
      if (!doctorsRes.ok || !apptsRes.ok) throw new Error("Failed to fetch data");

      const doctorsData = await doctorsRes.json();
      const apptsData = await apptsRes.json();

      setDoctors(doctorsData);
      setAppointments(apptsData.appointments);

      if (doctorsData.length > 0) setSelectedDoctor(doctorsData[0]);
    } catch (err) {
      console.error(err);
    }
  }, [getAuthHeader]);

  useEffect(() => {
    fetchPatientData();
  }, [fetchPatientData]);

  useEffect(() => {
    if (selectedApptForChat) {
      socket.emit("join_room", selectedApptForChat.id);
      socket.on("chat_history", (history) => setMessages(history));
      socket.on("receive_message", (message) => setMessages((prev) => [...prev, message]));
    }
    return () => {
      socket.off("chat_history");
      socket.off("receive_message");
    };
  }, [selectedApptForChat]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim() && selectedApptForChat) {
      socket.emit("send_message", {
        appointmentId: selectedApptForChat.id,
        message: newMessage,
        senderName: auth.name || "Patient",
        senderRole: "patient",
      });
      setNewMessage("");
    }
  };

  const handleFormChange = (e) => {
    setFormState({ ...formState, [e.target.name]: e.target.value });
  };

  const handleNewRequest = async (e) => {
    e.preventDefault();
    if (!selectedDoctor || !formState.reason) return;
    setSubmitting(true);
    const formData = new FormData();
    formData.append("doctor", selectedDoctor);
    Object.keys(formState).forEach((key) => formData.append(key, formState[key]));
    if (file) formData.append("document", file);

    try {
      const headers = getAuthHeader();
      // Important: Do not set Content-Type when sending FormData (browser sets it automatically)
      const res = await fetch("http://localhost:8000/appointments", {
        method: "POST",
        headers: headers,
        body: formData,
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to submit request: ${errorText}`);
      }

      const newAppointment = await res.json();
      setAppointments((prev) => [...prev, newAppointment]);
      setSubmitting(false);
      setFormState({
        reason: "",
        symptoms: "",
        medical_history: "",
        medications: "",
        allergies: "",
      });
      setFile(null);
      setActiveTab("my_consultations");
      setSelectedApptForChat(newAppointment);
    } catch (err) {
      console.error(err);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Patient Dashboard</h1>
          <button
            onClick={() => setAuth(null)}
            className="flex items-center space-x-2 px-4 py-2 rounded-md text-sm text-gray-600 bg-gray-100 hover:bg-gray-200"
          >
            <FiLogOut />
            <span>Logout</span>
          </button>
        </div>
      </header>
      <main className="max-w-4xl mx-auto p-4">
        <div className="flex border-b mb-4">
          <button
            onClick={() => setActiveTab("new_request")}
            className={`py-2 px-4 ${
              activeTab === "new_request" ? "border-b-2 border-teal-500 font-semibold text-teal-600" : "text-gray-500"
            }`}
          >
            New Appointment Request
          </button>
          <button
            onClick={() => setActiveTab("my_consultations")}
            className={`py-2 px-4 ${
              activeTab === "my_consultations" ? "border-b-2 border-teal-500 font-semibold text-teal-600" : "text-gray-500"
            }`}
          >
            My Consultations
          </button>
        </div>
        {activeTab === "new_request" && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Appointment Request Form</h2>
            <form onSubmit={handleNewRequest} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Select Doctor</label>
                <select
                  name="doctor"
                  value={selectedDoctor}
                  onChange={(e) => setSelectedDoctor(e.target.value)}
                  className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-teal-500 focus:border-teal-500"
                >
                  {doctors.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Primary Reason for Visit</label>
                  <input
                    type="text"
                    name="reason"
                    value={formState.reason}
                    onChange={handleFormChange}
                    required
                    className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Current Allergies</label>
                  <input
                    type="text"
                    name="allergies"
                    value={formState.allergies}
                    onChange={handleFormChange}
                    className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Describe Your Symptoms</label>
                <textarea
                  name="symptoms"
                  value={formState.symptoms}
                  onChange={handleFormChange}
                  rows="4"
                  className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Relevant Medical History</label>
                  <textarea
                    name="medical_history"
                    value={formState.medical_history}
                    onChange={handleFormChange}
                    rows="3"
                    className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Current Medications</label>
                  <textarea
                    name="medications"
                    value={formState.medications}
                    onChange={handleFormChange}
                    rows="3"
                    className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Upload Document (Optional)</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                  <div className="space-y-1 text-center">
                    <FiUploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-teal-600 hover:text-teal-500"
                      >
                        <span>Upload a file</span>
                        <input
                          id="file-upload"
                          type="file"
                          onChange={(e) => setFile(e.target.files[0])}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <p className="text-xs text-gray-500">{file ? file.name : "PNG, JPG, PDF"}</p>
                  </div>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700 disabled:bg-gray-400"
              >
                {submitting ? "Submitting..." : "Submit Request"}
              </button>
            </form>
          </div>
        )}
        {activeTab === "my_consultations" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1 bg-white rounded-xl shadow-md p-4 space-y-2 h-fit">
              <h2 className="text-lg font-bold">Your Appointments</h2>
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  onClick={() => setSelectedApptForChat(appt)}
                  className={`p-2 rounded-lg cursor-pointer ${
                    selectedApptForChat?.id === appt.id ? "bg-teal-100 border-teal-500 border-l-4" : "hover:bg-gray-100"
                  }`}
                >
                  <p className="font-semibold">{appt.doctor}</p>
                  <p className="text-xs text-gray-500">{appt.status}</p>
                </div>
              ))}
            </div>
            <div className="md:col-span-2 bg-white rounded-xl shadow-md p-4">
              {selectedApptForChat ? (
                <div className="flex flex-col h-[70vh]">
                  <h3 className="text-lg font-bold mb-2">Chat with {selectedApptForChat.doctor}</h3>
                  <div className="flex-grow border rounded-lg p-3 overflow-y-auto mb-2 space-y-3 bg-gray-50">
                    {messages.map((msg, index) => (
                      <div key={index} className={`flex ${msg.role === "patient" ? "justify-end" : "justify-start"}`}>
                        <div className={`p-3 rounded-lg max-w-xs ${msg.role === "patient" ? "bg-teal-500 text-white" : "bg-gray-200"}`}>
                          {msg.text}
                        </div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>
                  <form onSubmit={handleSendMessage} className="flex space-x-2">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="flex-grow border rounded-lg p-2"
                      placeholder="Type a message..."
                    />
                    <button type="submit" className="bg-teal-600 text-white p-3 rounded-lg">
                      <FiSend />
                    </button>
                  </form>
                </div>
              ) : (
                <div className="text-center text-gray-500 pt-24 flex flex-col items-center h-full justify-center">
                  <FiMessageSquare size={48} className="mb-4 text-gray-400" />
                  <h2 className="text-xl font-semibold">Select an Appointment</h2>
                  <p>Choose an appointment from the list to view the consultation chat.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
