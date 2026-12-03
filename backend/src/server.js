import cors from 'cors';
import express from 'express';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json({ limit: '20kb' }));

const doctors = [
  { id: 'dr-sarah-lim', name: 'Dr. Sarah Lim', specialty: 'General Practitioner', availability: 'Available now', initials: 'SL', tone: 'coral' },
  { id: 'dr-aiman-rashid', name: 'Dr. Aiman Rashid', specialty: 'Family Medicine', availability: 'Available now', initials: 'AR', tone: 'teal' },
  { id: 'dr-priya-nair', name: 'Dr. Priya Nair', specialty: 'Internal Medicine', availability: 'Available now', initials: 'PN', tone: 'violet' },
];

const consultations = [
  { id: 'visit-seed-upcoming', patientId: 'patient-jamie-lee', doctorId: 'dr-sarah-lim', doctorName: 'Dr. Sarah Lim', specialty: 'General Practitioner', type: 'Chat', preferredTime: new Date(Date.now() + 86400000).toISOString(), reason: 'Follow-up consultation', status: 'Scheduled' },
  { id: 'visit-seed-completed', patientId: 'patient-jamie-lee', doctorId: 'dr-aiman-rashid', doctorName: 'Dr. Aiman Rashid', specialty: 'Family Medicine', type: 'Video', preferredTime: new Date(Date.now() - 7 * 86400000).toISOString(), reason: 'Annual check-up', status: 'Completed' },
  { id: 'visit-seed-past', patientId: 'patient-jamie-lee', doctorId: 'dr-priya-nair', doctorName: 'Dr. Priya Nair', specialty: 'Internal Medicine', type: 'Chat', preferredTime: new Date(Date.now() - 30 * 86400000).toISOString(), reason: 'Review symptoms', status: 'Completed' },
];

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/doctors', (_req, res) => res.json(doctors));

app.get('/consultations', (req, res) => {
  const patientId = req.query.patientId ?? 'patient-jamie-lee';
  const result = consultations
    .filter((visit) => visit.patientId === patientId)
    .sort((a, b) => new Date(b.preferredTime).getTime() - new Date(a.preferredTime).getTime());
  res.json(result);
});

app.post('/consultations', (req, res) => {
  const { doctorId, type, preferredTime, reason, patientId = 'patient-jamie-lee' } = req.body ?? {};
  const doctor = doctors.find((item) => item.id === doctorId);
  const time = new Date(preferredTime);

  if (!doctor) return res.status(400).json({ error: 'Choose a valid doctor.' });
  if (!['Chat', 'Video'].includes(type)) return res.status(400).json({ error: 'Consultation type must be Chat or Video.' });
  if (!preferredTime || Number.isNaN(time.getTime()) || time.getTime() <= Date.now()) {
    return res.status(400).json({ error: 'Choose a future consultation time.' });
  }
  if (typeof reason !== 'string' || reason.trim().length < 5 || reason.trim().length > 500) {
    return res.status(400).json({ error: 'Reason must be between 5 and 500 characters.' });
  }

  const visit = {
    id: randomUUID(), patientId, doctorId, doctorName: doctor.name,
    specialty: doctor.specialty, type, preferredTime: time.toISOString(),
    reason: reason.trim(), status: 'Scheduled',
  };
  consultations.unshift(visit);
  return res.status(201).json(visit);
});

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));

export { app };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(port, () => console.log(`HealthLink API listening at http://localhost:${port}`));
}
