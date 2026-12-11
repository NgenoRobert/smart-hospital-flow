import { useMemo, useState, type ReactNode } from 'react'
import { Analytics } from '@vercel/analytics/react'
import './App.css'

type LabStatus = 'Processing' | 'Delayed' | 'Verified Ready'
type DoctorStatus = 'In Consultation' | 'In Ward/Surgery' | 'In Meeting' | 'Available'
type Patient = {
  id: string
  name: string
  initials: string
  visit: string
  test: string
  labStatus: LabStatus
  doctor: string
  room: string
  doctorStatus: DoctorStatus
  returnMinutes: number
  queueAhead: number
  sampleTime: string
  phone: string
}
type Message = { id: number; time: string; text: string; direction: 'out' | 'in'; channel: 'SMS' | 'USSD'; patientId: string }
type Referral = { id: number; patient: string; issue: string; destination: string; time: string }

const initialPatients: Patient[] = [
  { id: 'OP-2048', name: 'Amara Okafor', initials: 'AO', visit: 'OPD · Cardiology', test: 'Full blood count', labStatus: 'Processing', doctor: 'Dr. N. Mensah', room: 'Room 12', doctorStatus: 'In Consultation', returnMinutes: 18, queueAhead: 3, sampleTime: '10:42', phone: '+254 712 ••• 482' },
  { id: 'OP-2047', name: 'Daniel Mwangi', initials: 'DM', visit: 'OPD · Endocrinology', test: 'HbA1c', labStatus: 'Verified Ready', doctor: 'Dr. L. Achieng', room: 'Room 17', doctorStatus: 'In Meeting', returnMinutes: 25, queueAhead: 2, sampleTime: '09:18', phone: '+254 722 ••• 910' },
  { id: 'OP-2046', name: 'Grace Njeri', initials: 'GN', visit: 'OPD · Family medicine', test: 'Malaria RDT', labStatus: 'Delayed', doctor: 'Dr. P. Otieno', room: 'Room 04', doctorStatus: 'Available', returnMinutes: 0, queueAhead: 1, sampleTime: '09:05', phone: '+254 733 ••• 161' },
  { id: 'OP-2045', name: 'Joseph Kibet', initials: 'JK', visit: 'OPD · General clinic', test: 'Lipid profile', labStatus: 'Processing', doctor: 'Dr. N. Mensah', room: 'Room 12', doctorStatus: 'In Consultation', returnMinutes: 18, queueAhead: 4, sampleTime: '10:56', phone: '+254 701 ••• 337' },
]

const initialMessages: Message[] = [
  { id: 1, time: '10:42', text: 'CityCare: Your sample is received for FBC. We will text you when it is verified. Ref OP-2048.', direction: 'out', channel: 'SMS', patientId: 'OP-2048' },
  { id: 2, time: '10:44', text: '1 Check status   2 Directions   3 Talk to registry', direction: 'out', channel: 'USSD', patientId: 'OP-2048' },
  { id: 3, time: '10:45', text: '1', direction: 'in', channel: 'USSD', patientId: 'OP-2048' },
  { id: 4, time: '10:45', text: 'Sample processing. Estimated result time: 25 min. Reply 0 to return to menu.', direction: 'out', channel: 'USSD', patientId: 'OP-2048' },
  { id: 5, time: '10:51', text: 'CityCare: Your HbA1c result is verified. Dr. L. Achieng is in a meeting (~25 min). Reply 1 to wait, 2 for cover clinic, or 3 for a return slot.', direction: 'out', channel: 'SMS', patientId: 'OP-2047' },
  { id: 6, time: '10:37', text: 'CityCare: Your malaria sample needs an extra technician check. New estimate: 20 min. Please wait near the lab.', direction: 'out', channel: 'SMS', patientId: 'OP-2046' },
  { id: 7, time: '10:56', text: 'CityCare: Your lipid profile sample is received. We will text you when it is verified. Ref OP-2045.', direction: 'out', channel: 'SMS', patientId: 'OP-2045' },
]

const doctorStatuses: DoctorStatus[] = ['In Consultation', 'In Ward/Surgery', 'In Meeting', 'Available']

const issueGuidance: Record<string, { title: string; desk: string; location: string; documents: string; walk: number; queue: number; reason: string }> = {
  'Missing insurance ID': { title: 'Insurance ID is missing', desk: 'Insurance & Membership Desk', location: 'Ground floor · East wing · Desk 04', documents: 'National ID or passport, insurer name, and a photo of your membership card if available.', walk: 4, queue: 12, reason: 'Missing insurance identifier' },
  'Coverage not active': { title: 'Coverage needs verification', desk: 'Payer Verification Desk', location: 'Ground floor · Main reception · Desk 02', documents: 'National ID, insurance card, and pre-authorization letter (if your plan requires one).', walk: 3, queue: 18, reason: 'Coverage status requires payer check' },
  'Billing mismatch': { title: 'A billing item needs review', desk: 'Billing Support Desk', location: 'Ground floor · Cash office · Window 3', documents: 'Visit slip, itemized bill, and payment receipt or insurer guarantee letter.', walk: 6, queue: 9, reason: 'Billing code or amount mismatch' },
  'Referral missing': { title: 'Referral details are incomplete', desk: 'Outpatient Registry', location: 'Ground floor · Registration hall · Desk 01', documents: 'Referral letter, previous clinic notes, and your appointment slip.', walk: 5, queue: 8, reason: 'Referral documentation incomplete' },
}

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const shapes: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    flask: <><path d="M9 3h6M10 3v7l-5.3 8.1A2 2 0 0 0 6.4 21h11.2a2 2 0 0 0 1.7-2.9L14 10V3" /><path d="M8 15h8" /></>,
    message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    phone: <><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M11 18h2" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{shapes[name] ?? shapes.grid}</svg>
}

function App() {
  const [patients, setPatients] = useState(initialPatients)
  const [selectedId, setSelectedId] = useState('OP-2048')
  const [view, setView] = useState<'overview' | 'patient' | 'registry'>('overview')
  const [messages, setMessages] = useState(initialMessages)
  const [referrals, setReferrals] = useState<Referral[]>([])
  const [issue, setIssue] = useState('Missing insurance ID')
  const [insuranceId, setInsuranceId] = useState('')
  const [accessibleRoute, setAccessibleRoute] = useState(false)
  const [preferredOption, setPreferredOption] = useState('')
  const [ussdInput, setUssdInput] = useState('')
  const [toast, setToast] = useState('')
  const [showOnlyActionable, setShowOnlyActionable] = useState(false)
  const [dateLabel] = useState(() => new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }))

  const selected = patients.find((patient) => patient.id === selectedId) ?? patients[0]
  const guidance = issueGuidance[issue]
  const doctorInitials = selected.doctor.replace('Dr. ', '').split(' ').map((part) => part[0]).join('')
  const estimatedWait = selected.queueAhead * 8 + (selected.doctorStatus === 'Available' ? 0 : selected.returnMinutes)
  const visiblePatients = showOnlyActionable ? patients.filter((patient) => patient.labStatus !== 'Verified Ready') : patients

  const timestamp = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  const notify = (text: string, channel: Message['channel'] = 'SMS', direction: Message['direction'] = 'out') => {
    setMessages((current) => [...current, { id: Date.now(), time: timestamp(), text, direction, channel, patientId: selected.id }])
  }
  const updatePatient = (id: string, update: Partial<Patient>) => {
    setPatients((current) => current.map((patient) => patient.id === id ? { ...patient, ...update } : patient))
  }
  const updateDoctorStatus = (status: DoctorStatus, returnMinutes: number) => {
    setPatients((current) => current.map((patient) => patient.doctor === selected.doctor ? { ...patient, doctorStatus: status, returnMinutes } : patient))
  }
  const showToast = (text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(''), 2800)
  }
  const markVerified = () => {
    if (selected.labStatus === 'Verified Ready') return
    updatePatient(selected.id, { labStatus: 'Verified Ready' })
    const routing = selected.doctorStatus === 'Available'
      ? `${selected.doctor} is available. Please join the consultation queue at ${selected.room}. Est. wait ${Math.max(5, selected.queueAhead * 8)} min.`
      : `${selected.doctor} is ${selected.doctorStatus.toLowerCase()} and is expected back in ~${selected.returnMinutes} min. Wait in the Results Bay, join the cover clinic, or book a return slot.`
    notify(`CityCare: ${selected.test} verified by lab. ${routing} Ref ${selected.id}.`)
    showToast('Result verified · patient notification sent')
  }
  const markEmergency = () => {
    updateDoctorStatus('In Ward/Surgery', 35)
    notify(`CityCare update: ${selected.doctor} has been called to an emergency. Estimated return ~35 min. Please wait in Results Bay, choose cover clinic, or reply SLOT to book a return.`)
    showToast('Emergency status updated · patient informed')
  }
  const sendOption = (option: string) => {
    setPreferredOption(option)
    const text = option === 'Cover clinic'
      ? `You are on the cover clinic queue. Please go to Room 08. Estimated wait: 24 min.`
      : option === 'Timed return'
        ? `Return slot reserved for ${new Date(Date.now() + Math.max(selected.returnMinutes, 30) * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Please check in at ${selected.room} reception.`
        : 'You are marked to wait in the Results Bay, Level 1, near the lab. We will update you if the queue changes.'
    notify(`CityCare: ${text} Ref ${selected.id}.`)
    showToast(`${option} selected · confirmation sent`)
  }
  const submitReferral = () => {
    if (!insuranceId.trim() && issue === 'Missing insurance ID') {
      showToast('Referral logged · patient should bring a photo ID')
    } else {
      showToast('Referral logged · directions sent to patient')
    }
    const directions = accessibleRoute ? `${guidance.location}. Use the step-free route via the East lobby elevator.` : guidance.location
    setReferrals((current) => [{ id: Date.now(), patient: selected.id, issue: guidance.reason, destination: guidance.desk, time: timestamp() }, ...current])
    notify(`CityCare directions: Go to ${guidance.desk}, ${directions}. Bring ${guidance.documents}`, 'SMS')
    setView('registry')
  }
  const handleUssd = () => {
    const input = ussdInput.trim()
    if (!input) return
    notify(input, 'USSD', 'in')
    if (input === '1') {
      notify(`${selected.labStatus === 'Verified Ready' ? `${selected.test} is verified ready.` : `Your ${selected.test} is ${selected.labStatus.toLowerCase()}.`} Est. wait ${estimatedWait} min.`, 'USSD')
    } else if (input === '2') {
      notify(`Registry: ${guidance.desk}, ${guidance.location}. Walk ~${guidance.walk} min.`, 'USSD')
    } else {
      notify('CityCare: A registry navigator will help you. Visit Main reception, Desk 01.', 'USSD')
    }
    setUssdInput('')
  }

  const metrics = useMemo(() => ({
    waiting: patients.filter((patient) => patient.labStatus === 'Processing' || patient.labStatus === 'Delayed').length,
    ready: patients.filter((patient) => patient.labStatus === 'Verified Ready').length,
    delayed: patients.filter((patient) => patient.labStatus === 'Delayed').length,
  }), [patients])

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><span>+</span></div>
          <div><strong>careflow</strong><small>HOSPITAL OPERATIONS</small></div>
        </div>
        <div className="facility-switch"><span className="facility-dot" /><span><b>CityCare Hospital</b><small>Outpatient department</small></span><span className="switch-chevron">⌄</span></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={view === 'overview' ? 'nav-item active' : 'nav-item'} onClick={() => setView('overview')}><Icon name="grid" /><span>Flow overview</span><span className="nav-count">4</span></button>
          <button className={view === 'registry' ? 'nav-item active' : 'nav-item'} onClick={() => setView('registry')}><Icon name="users" /><span>Registry & triage</span></button>
          <button className="nav-item" onClick={() => setView('overview')}><Icon name="flask" /><span>Lab queue</span><span className="nav-count alert-count">{metrics.delayed}</span></button>
          <button className={view === 'patient' ? 'nav-item active' : 'nav-item'} onClick={() => setView('patient')}><Icon name="message" /><span>Patient messages</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon">?</div><b>Need a hand?</b><p>Open the quick-start guide for your team.</p><button onClick={() => showToast('Quick-start guide opened')}>View guide <Icon name="arrow" size={14} /></button></div>
          <div className="user-profile"><div className="user-avatar">JM</div><div><b>Jordan Mwangi</b><small>OPD coordinator</small></div><span className="profile-menu">···</span></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Operations <Icon name="chevron" size={14} /><b>{view === 'registry' ? 'Registry & triage' : view === 'patient' ? 'Patient messages' : 'Flow overview'}</b></div>
          <div className="topbar-right"><span className="live-indicator"><i /> Live updates</span><span className="top-divider" /><button className="icon-button" aria-label="Notifications" onClick={() => showToast('You’re all caught up')}><Icon name="bell" /></button><div className="date-label">{dateLabel} <span>▾</span></div></div>
        </header>

        <div className="page-wrap">
          <div className="page-heading">
            <div><div className="eyebrow">TUESDAY · MORNING SHIFT</div><h1>{view === 'registry' ? 'Registry & triage' : view === 'patient' ? 'Patient updates' : 'Outpatient flow'}</h1><p>{view === 'registry' ? 'Resolve registration roadblocks with clear, patient-ready directions.' : view === 'patient' ? 'Preview the patient experience across smartphone and feature-phone channels.' : 'A calmer visit starts with knowing what happens next.'}</p></div>
            <button className="primary-button" onClick={() => { setSelectedId('OP-2048'); setView('overview'); showToast('New patient flow started') }}><span>＋</span> New patient flow</button>
          </div>

          {view === 'overview' && <>
            <section className="metric-grid" aria-label="Queue summary">
              <Metric icon="users" label="Patients in flow" value="28" detail="Across 4 outpatient clinics" tone="blue" />
              <Metric icon="clock" label="Awaiting lab results" value={String(metrics.waiting + 11)} detail="Average turnaround 32 min" tone="amber" />
              <Metric icon="check" label="Results verified today" value={String(metrics.ready + 36)} detail="↑ 12% vs. last Tuesday" tone="green" />
              <Metric icon="pin" label="Registry referrals" value={String(referrals.length + 7)} detail="3 resolved this morning" tone="violet" />
            </section>
            <section className="content-grid">
              <div className="panel queue-panel">
                <div className="panel-header"><div><div className="panel-kicker">LIVE QUEUE <span className="pulse-dot" /></div><h2>Lab & doctor flow</h2><p>Track samples, verify results, and route patients.</p></div><button className="quiet-button" onClick={() => setShowOnlyActionable((current) => !current)}>{showOnlyActionable ? 'Show all patients' : 'All patients'} <span>⌄</span></button></div>
                <div className="queue-summary"><div><span className="summary-icon lab-icon"><Icon name="flask" size={17} /></span><span><b>{metrics.waiting + 11} samples</b><small>in the lab queue</small></span></div><div className="summary-split" /><div><span className="summary-icon ready-icon"><Icon name="check" size={17} /></span><span><b>{metrics.ready + 36} verified</b><small>ready for review</small></span></div><div className="queue-time"><Icon name="clock" size={14} /> ~32 min avg.</div></div>
                <div className="table-scroll"><table className="patient-table"><thead><tr><th>PATIENT</th><th>TEST / SAMPLE</th><th>LAB STATUS</th><th>DOCTOR STATUS</th><th>EST. NEXT STEP</th></tr></thead><tbody>
                  {visiblePatients.map((patient) => <tr key={patient.id} className={patient.id === selectedId ? 'selected-row' : ''} onClick={() => setSelectedId(patient.id)}>
                    <td><div className="patient-cell"><div className={`patient-avatar avatar-${patient.initials.toLowerCase()}`}>{patient.initials}</div><div><b>{patient.name}</b><small>{patient.id} · {patient.visit.split('·')[1]?.trim()}</small></div></div></td>
                    <td><b className="test-name">{patient.test}</b><small className="table-subtext">Sample · {patient.sampleTime}</small></td>
                    <td><StatusPill value={patient.labStatus} /></td>
                    <td><span className={`doctor-label ${patient.doctorStatus === 'Available' ? 'doctor-available' : ''}`}><i />{patient.doctorStatus}</span></td>
                    <td><span className="next-step">{patient.labStatus === 'Verified Ready' ? patient.doctorStatus === 'Available' ? 'Join clinic queue' : `Return in ~${patient.returnMinutes}m` : patient.labStatus === 'Delayed' ? 'Check sample' : 'Awaiting result'} <Icon name="chevron" size={13} /></span></td>
                  </tr>)}
                </tbody></table></div>
                <div className="table-footer"><span>Showing {visiblePatients.length} of 28 patients</span><button onClick={() => showToast('Full queue loaded')}>View full queue <Icon name="arrow" size={13} /></button></div>
              </div>
              <div className="panel patient-card-panel">
                <div className="patient-card-header"><div><div className="panel-kicker">SELECTED PATIENT</div><h2>Flow details</h2></div><button className="more-button" aria-label="More options">···</button></div>
                <div className="selected-patient"><div className={`patient-avatar big-avatar avatar-${selected.initials.toLowerCase()}`}>{selected.initials}</div><div><h3>{selected.name}</h3><span>{selected.id} <i>·</i> {selected.visit}</span></div></div>
                <div className="flow-timeline">
                  <div className="timeline-item done"><div className="timeline-marker"><Icon name="check" size={12} /></div><div><b>Registered & checked in</b><small>Front desk · 09:26</small></div><span className="timeline-state">DONE</span></div>
                  <div className="timeline-item done"><div className="timeline-marker"><Icon name="check" size={12} /></div><div><b>Sample collected</b><small>{selected.test} · {selected.sampleTime}</small></div><span className="timeline-state">DONE</span></div>
                  <div className={`timeline-item ${selected.labStatus === 'Verified Ready' ? 'done' : 'current'}`}><div className="timeline-marker">{selected.labStatus === 'Verified Ready' ? <Icon name="check" size={12} /> : <Icon name="clock" size={12} />}</div><div><b>{selected.labStatus === 'Verified Ready' ? 'Result verified' : selected.labStatus === 'Delayed' ? 'Sample delayed' : 'Lab processing'}</b><small>{selected.labStatus === 'Verified Ready' ? 'Verified by technician · just now' : selected.labStatus === 'Delayed' ? 'Technician review needed · +20 min' : 'Technician review pending'}</small></div><span className="timeline-state">{selected.labStatus === 'Verified Ready' ? 'READY' : 'IN PROGRESS'}</span></div>
                  <div className={`timeline-item ${selected.labStatus === 'Verified Ready' ? 'current' : 'upcoming'}`}><div className="timeline-marker"><Icon name="users" size={12} /></div><div><b>Doctor review</b><small>{selected.doctor} · {selected.doctorStatus}</small></div><span className="timeline-state">{selected.doctorStatus === 'Available' ? 'AVAILABLE' : `~${selected.returnMinutes} MIN`}</span></div>
                </div>
                <div className="estimate-card"><div><span className="estimate-clock"><Icon name="clock" size={16} /></span><span><b>Estimated next step</b><small>Queue + service-time estimate</small></span></div><strong>{estimatedWait === 0 ? 'Now' : `~${estimatedWait} min`}</strong><p>Based on {selected.queueAhead} patient{selected.queueAhead === 1 ? '' : 's'} ahead · average consult 8 min. Estimate only.</p></div>
                <div className="card-actions">
                  <button className="verify-button" disabled={selected.labStatus === 'Verified Ready'} onClick={markVerified}><Icon name="check" size={16} />{selected.labStatus === 'Verified Ready' ? 'Result verified' : 'Verify result & notify'}</button>
                  <button className="text-button" onClick={() => setView('patient')}>View patient messages <Icon name="arrow" size={13} /></button>
                </div>
              </div>
            </section>
            <section className="lower-grid">
              <div className="panel doctor-panel"><div className="panel-header compact-header"><div><div className="panel-kicker">CARE TEAM</div><h2>Doctor availability</h2></div><span className="policy-tag"><span /> Live status</span></div><div className="doctor-controls"><div className="doctor-profile"><div className="doctor-avatar">{doctorInitials}</div><div><b>{selected.doctor}</b><small>{selected.visit.split('·')[1]?.trim()} · {selected.room}</small></div></div><select aria-label="Doctor status" value={selected.doctorStatus} onChange={(event) => updateDoctorStatus(event.target.value as DoctorStatus, event.target.value === 'Available' ? 0 : event.target.value === 'In Meeting' ? 20 : 35)}>{doctorStatuses.map((status) => <option key={status}>{status}</option>)}</select></div><div className="doctor-alert"><span className="alert-symbol">!</span><p>{selected.doctorStatus === 'Available' ? `Doctor is available. Route ready patients to ${selected.room}.` : `${selected.doctor} is ${selected.doctorStatus.toLowerCase()}. Patients get an update with an estimated return time.`}</p><button onClick={markEmergency}>Simulate emergency</button></div></div>
              <div className="panel route-panel"><div className="panel-header compact-header"><div><div className="panel-kicker">SMART ROUTING</div><h2>Patient next-step options</h2></div><span className="policy-tag enabled"><span /> Policy enabled</span></div><p className="route-intro">When results are ready but a doctor is away, offer patients a clear choice.</p><div className="route-options">{['Wait in Results Bay', 'Cover clinic queue', 'Timed return slot'].map((option, index) => <button key={option} className={preferredOption === option.replace(' slot', '') ? 'route-option chosen' : 'route-option'} onClick={() => sendOption(option === 'Timed return slot' ? 'Timed return' : option === 'Cover clinic queue' ? 'Cover clinic' : 'Wait in Results Bay')}><span className={`route-number n${index + 1}`}>0{index + 1}</span><span><b>{option}</b><small>{index === 0 ? 'Level 1 · near the lab' : index === 1 ? 'Room 08 · ~24 min wait' : 'Reserve a check-in time'}</small></span><Icon name="chevron" size={15} /></button>)}</div></div>
            </section>
          </>}

          {view === 'registry' && <section className="registry-layout">
            <div className="panel registry-form"><div className="panel-header"><div><div className="panel-kicker">REGISTRY NAVIGATOR</div><h2>Resolve a registration issue</h2><p>Get a clear referral and send directions to the patient.</p></div><span className="ai-chip"><span>✦</span> Assist</span></div>
              <label className="field-label" htmlFor="patient-select">PATIENT</label><select className="form-select" id="patient-select" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name} · {patient.id}</option>)}</select>
              <label className="field-label" htmlFor="issue-select">WHAT IS BLOCKING REGISTRATION?</label><select className="form-select" id="issue-select" value={issue} onChange={(event) => setIssue(event.target.value)}>{Object.keys(issueGuidance).map((item) => <option key={item}>{item}</option>)}</select>
              <label className="field-label" htmlFor="insurance-id">INSURANCE / MEMBER ID <span className="optional">(optional)</span></label><div className="input-wrap"><input id="insurance-id" value={insuranceId} onChange={(event) => setInsuranceId(event.target.value)} placeholder="e.g. NHIF-2049-7781" /><span>⌕</span></div>
              <div className="toggle-row"><div><b>Patient needs accessible route</b><small>Show step-free directions and assistance point</small></div><button className={`toggle ${accessibleRoute ? 'toggle-on' : ''}`} role="switch" aria-checked={accessibleRoute} aria-label="Accessible route" onClick={() => setAccessibleRoute((current) => !current)}><span /></button></div>
              <button className="primary-button full-button" onClick={submitReferral}>Log referral & send directions <Icon name="arrow" size={15} /></button>
              <div className="privacy-note"><span>🔒</span> Use the minimum patient details needed to route care.</div>
            </div>
            <div className="registry-side">
              <div className="panel recommendation-card"><div className="recommendation-title"><div className="recommend-icon"><Icon name="pin" size={18} /></div><div><div className="panel-kicker">RECOMMENDED NEXT STEP</div><h2>{guidance.title}</h2></div></div><div className="desk-destination"><div className="destination-mark"><Icon name="users" size={17} /></div><div><small>GO TO THIS DESK</small><b>{guidance.desk}</b><span>{accessibleRoute ? 'Step-free route · East lobby elevator' : guidance.location}</span></div></div><div className="guidance-grid"><div><small>WALKING TIME</small><b>~{guidance.walk} min</b><span>From outpatient reception</span></div><div><small>EST. QUEUE</small><b>~{guidance.queue} min</b><span>Estimate · 3 people ahead</span></div></div><div className="document-list"><b>Bring these documents</b><p>{guidance.documents}</p></div><div className="recommend-foot"><span>✦ Suggested from common registry cases</span><button onClick={() => notify(`CityCare directions: ${guidance.desk}, ${accessibleRoute ? `${guidance.location}. Use the step-free route via the East lobby elevator` : guidance.location}. Bring ${guidance.documents}`)}>Send directions <Icon name="arrow" size={13} /></button></div></div>
              <div className="panel referrals-panel"><div className="panel-header compact-header"><div><div className="panel-kicker">RECENT ACTIVITY</div><h2>Referral log</h2></div><span className="log-count">{referrals.length} new</span></div>{referrals.length === 0 ? <div className="empty-log"><span><Icon name="check" size={17} /></span><div><b>Referral reasons are logged here</b><small>Resolve a roadblock to create the first entry.</small></div></div> : <div className="referral-list">{referrals.slice(0, 3).map((referral) => <div className="referral-item" key={referral.id}><div className="referral-avatar">{referral.patient.slice(-2)}</div><div><b>{referral.issue}</b><small>{referral.patient} · {referral.destination}</small></div><time>{referral.time}</time></div>)}</div>}</div>
            </div>
          </section>}

          {view === 'patient' && <section className="patient-view-layout">
            <div className="panel patient-preview-panel"><div className="panel-header"><div><div className="panel-kicker">PATIENT PREVIEW</div><h2>Mobile status & notifications</h2><p>Preview exactly what the patient sees on their phone.</p></div><div className="channel-tabs"><button className="active">Smartphone</button><button onClick={() => document.getElementById('sms-log')?.scrollIntoView({ behavior: 'smooth' })}>SMS / USSD</button></div></div>
              <div className="mobile-preview"><div className="mobile-frame"><div className="mobile-notch" /><div className="mobile-statusbar"><span>9:41</span><span>●●● ▮</span></div><div className="mobile-appbar"><div className="mobile-logo">+</div><b>CityCare</b><span className="mobile-bell"><Icon name="bell" size={16} /></span></div><div className="mobile-content"><div className="mobile-greeting">Good morning,</div><h3>{selected.name.split(' ')[0]} <span>👋</span></h3><div className="mobile-ref">VISIT REF <b>{selected.id}</b></div>              <div className="mobile-status-card"><span className="mobile-status-label"><i /> YOUR VISIT STATUS</span><h4>{selected.labStatus === 'Verified Ready' ? 'Results are ready' : selected.labStatus === 'Delayed' ? 'Sample is delayed' : 'Lab is processing'}</h4><p>{selected.labStatus === 'Verified Ready' ? selected.doctorStatus === 'Available' ? `Your ${selected.test} is verified. Please join the queue at ${selected.room}.` : `Your ${selected.test} is verified. ${selected.doctor} is away for ~${selected.returnMinutes} min.` : `Your ${selected.test} is being reviewed by our lab team.`}</p><div className="mobile-progress"><span className="progress-done" /><span className={selected.labStatus === 'Verified Ready' ? 'progress-done' : ''} /><span /></div><div className="mobile-progress-labels"><span>Sample received</span><span>{selected.labStatus === 'Verified Ready' ? 'Verified' : 'In progress'}</span></div></div>
                <div className="mobile-estimate"><span><Icon name="clock" size={15} /> ESTIMATED WAIT</span><b>{estimatedWait === 0 ? 'Ready now' : `~${estimatedWait} min`}</b><small>Queue + average service time · estimate</small></div>
                {selected.labStatus === 'Verified Ready' && selected.doctorStatus !== 'Available' && <div className="mobile-choice"><b>Your doctor is temporarily away</b><button onClick={() => sendOption('Wait in Results Bay')}>Wait in Results Bay <Icon name="chevron" size={13} /></button><button onClick={() => sendOption('Cover clinic')}>Join cover clinic <Icon name="chevron" size={13} /></button><button onClick={() => sendOption('Timed return')}>Book a return slot <Icon name="chevron" size={13} /></button></div>}
                <button className="mobile-help" onClick={() => setView('registry')}><Icon name="pin" size={15} /> Need help with registration? <Icon name="chevron" size={13} /></button></div><div className="mobile-home" /></div></div>
              <div className="preview-caption"><span><Icon name="phone" size={15} /> Mobile patient view</span><button onClick={markVerified} disabled={selected.labStatus === 'Verified Ready'}>{selected.labStatus === 'Verified Ready' ? 'Result verified' : 'Simulate result ready'} <Icon name="arrow" size={13} /></button></div>
            </div>
            <div className="panel messages-panel" id="sms-log"><div className="panel-header"><div><div className="panel-kicker">LOW-BANDWIDTH CHANNEL</div><h2>SMS / USSD simulator</h2><p>Two-way messages for feature-phone users.</p></div><span className="sms-status"><i /> Connected</span></div><div className="sms-recipient"><div className="sms-avatar">{selected.initials}</div><div><b>{selected.name}</b><small>{selected.phone}</small></div><span className="sms-ref">{selected.id}</span></div><div className="message-log">{messages.filter((message) => message.patientId === selected.id).map((message) => <div key={message.id} className={`message-row ${message.direction === 'in' ? 'incoming' : ''}`}><div className="message-meta"><span>{message.direction === 'in' ? 'PATIENT' : 'CITYCARE'} · {message.channel}</span><time>{message.time}</time></div><div className="message-bubble">{message.text}</div></div>)}</div><div className="ussd-simulator"><div><span className="ussd-icon">⌘</span><b>Try a USSD reply</b><small>1 = status · 2 = directions · 3 = registry help</small></div><div className="ussd-input"><input aria-label="USSD reply" value={ussdInput} onChange={(event) => setUssdInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') handleUssd() }} placeholder="Type 1, 2, or 3" /><button onClick={handleUssd}>Send</button></div></div></div>
          </section>}
          <footer className="page-footer"><span>Careflow prototype <i>·</i> Synthetic data only <i>·</i> Estimates are not guarantees</span><span>For care coordination, not clinical decision-making</span></footer>
        </div>
      </main>
      {toast && <div className="toast"><span><Icon name="check" size={15} /></span>{toast}</div>}
      <Analytics />
    </div>
  )
}

function Metric({ icon, label, value, detail, tone }: { icon: string; label: string; value: string; detail: string; tone: string }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon name={icon} size={17} /></div><span className="metric-label">{label}</span><strong>{value}</strong><small>{detail}</small></div>
}

function StatusPill({ value }: { value: LabStatus }) {
  const className = value === 'Verified Ready' ? 'status-ready' : value === 'Delayed' ? 'status-delayed' : 'status-processing'
  return <span className={`status-pill ${className}`}><i />{value}</span>
}

export default App
