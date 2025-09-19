const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');
const auth = require('basic-auth');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// --- Application Setup ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "http://localhost:3000" } });

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
app.use('/uploads', express.static(uploadsDir));

// --- Persistent JSON Database ---
const dbPath = path.join(__dirname, 'db.json');
let db;
const readDb = () => {
    try {
        if (fs.existsSync(dbPath)) { 
            db = JSON.parse(fs.readFileSync(dbPath, 'utf8')); 
            if (!db.chats) {
                console.log("Initializing missing 'chats' object in db.json...");
                db.chats = {};
                writeDb();
            }
        } 
        else { throw new Error("DB file not found, creating a new one."); }
    } catch (error) {
        console.log("Creating database with sample data...");
        db = {
            users: { "doctor1": { "password": "password", "role": "doctor", "name": "Dr. Evelyn Reed" }, "patient1": { "password": "password", "role": "patient", "name": "Maria Garcia" } },
            doctors: ["Dr. Evelyn Reed", "Dr. Marcus Chen", "Dr. Sofia Patel"],
            appointments: [
                { id: 1, patient_username: 'patient1', patient_name: 'Maria Garcia', doctor: 'Dr. Evelyn Reed', status: 'pending', request_form: { reason: 'Annual Checkup', symptoms: 'None', medical_history: 'None', medications: 'None', allergies: 'None' }, document_path: null, document_name: null },
                { id: 2, patient_username: 'patient1', patient_name: 'Maria Garcia', doctor: 'Dr. Evelyn Reed', status: 'accepted', request_form: { reason: 'Follow-up', symptoms: 'Feeling better', medical_history: 'Hypertension', medications: 'Lisinopril', allergies: 'None' }, document_path: null, document_name: null }
            ],
            chats: {
                "1": [{ text: "Hello, I'd like to book a checkup.", sender: "Maria Garcia", role: "patient", time: new Date() }],
                "2": [{ text: "Following up as requested.", sender: "Maria Garcia", role: "patient", time: new Date() }]
            },
            appointment_id_counter: 3
        };
        writeDb();
    }
};
const writeDb = () => fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
readDb();

// --- File Upload & Auth Middleware ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, `${req.user.username}-${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });
const requireAuth = (req, res, next) => {
    const credentials = auth(req);
    if (!credentials || !db.users[credentials.name]) {
        return res.status(401).set('WWW-Authenticate', 'Basic realm="Access requires login"').end();
    }
    req.user = { username: credentials.name, role: db.users[credentials.name].role, name: db.users[credentials.name].name };
    next();
};

// --- API Endpoints ---
app.get('/login', requireAuth, (req, res) => res.json({ username: req.user.username, role: req.user.role }));
app.get('/doctors', (req, res) => res.json(db.doctors));

app.get('/doctor-data', requireAuth, (req, res) => {
    if (req.user.role !== 'doctor') return res.status(403).send('Forbidden');
    res.json({ appointments: db.appointments.filter(appt => appt.doctor === req.user.name) });
});

app.get('/patient-data', requireAuth, (req, res) => {
    if (req.user.role !== 'patient') return res.status(403).send('Forbidden');
    res.json({ appointments: db.appointments.filter(appt => appt.patient_username === req.user.username) });
});

app.post('/appointments', requireAuth, upload.single('document'), (req, res) => {
    if (req.user.role !== 'patient') return res.status(403).send('Forbidden');
    const { doctor, reason, symptoms, medical_history, medications, allergies } = req.body;
    const newAppointment = {
        id: db.appointment_id_counter++, patient_username: req.user.username, patient_name: req.user.name,
        doctor, status: 'pending', request_form: { reason, symptoms, medical_history, medications, allergies },
        document_path: req.file ? `/uploads/${req.file.filename}` : null,
        document_name: req.file ? req.file.originalname : null
    };
    db.appointments.push(newAppointment);
    db.chats[newAppointment.id] = [];
    writeDb();
    io.emit('appointment_updated');
    res.status(201).json(newAppointment);
});

app.post('/appointments/:id/status', requireAuth, (req, res) => {
    if (req.user.role !== 'doctor') return res.status(403).send('Forbidden');
    const appointment = db.appointments.find(a => a.id === parseInt(req.params.id));
    if (!appointment) return res.status(404).send('Not Found');
    appointment.status = req.body.status;
    writeDb();
    io.emit('appointment_updated'); 
    res.json(appointment);
});

// --- Real-time Chat & Video Signaling Logic ---
io.on('connection', (socket) => {
    // Chat logic
    socket.on('join_room', (appointmentId) => {
        const room = appointmentId.toString();
        socket.join(room);
        socket.emit('chat_history', db.chats[appointmentId] || []);
    });
    socket.on('send_message', (data) => {
        const { appointmentId, message, senderName, senderRole } = data;
        const newMessage = { text: message, sender: senderName, role: senderRole, time: new Date() };
        if (!db.chats[appointmentId]) db.chats[appointmentId] = [];
        db.chats[appointmentId].push(newMessage);
        writeDb();
        io.to(appointmentId.toString()).emit('receive_message', newMessage);
    });

    // WebRTC Signaling Logic (NEWLY ADDED)
    socket.on('webrtc-join-call', (roomId) => {
        socket.join(roomId);
        // Notify the other user in the room that someone has joined
        socket.to(roomId).emit('webrtc-user-joined');
    });
    socket.on('webrtc-offer', (data) => {
        // Send the offer to the other user in the room
        socket.to(data.roomId).emit('webrtc-offer', data.offer);
    });
    socket.on('webrtc-answer', (data) => {
        // Send the answer back to the original caller
        socket.to(data.roomId).emit('webrtc-answer', data.answer);
    });
    socket.on('webrtc-ice-candidate', (data) => {
        // Relay ICE candidates to the other user in the room
        socket.to(data.roomId).emit('webrtc-ice-candidate', data.candidate);
    });
});

// --- Start Server ---
const PORT = 8000;
server.listen(PORT, () => console.log(`Server is running on http://localhost:${PORT}`));