import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Bell,
  Bot,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileSearch,
  Filter,
  Headphones,
  LayoutDashboard,
  ListFilter,
  Menu,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Settings2,
  Sparkles,
  UsersRound,
  Video,
  Volume2,
  X,
} from "lucide-react";

type Page =
  | "Overview"
  | "Candidates"
  | "Jobs"
  | "AI screening"
  | "Interviews"
  | "Voice agent"
  | "Reports";

type Candidate = {
  id: string;
  name: string;
  role: string;
  email: string;
  phone?: string;
  initials: string;
  color: string;
  score: number;
  stage: string;
  date: string;
};

type Job = {
  id: string;
  title: string;
  team: string;
  location: string;
  candidates: number;
  status: string;
  color: string;
};

type TeamChatMessage = {
  id: string;
  sender: string;
  text: string;
  sentAt: string;
};

type AssistantChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  sentAt: string;
};

type InterviewStatus = "Scheduled" | "Completed" | "No-show" | "Cancelled";

type Interview = {
  id: string;
  candidate: string;
  role: string;
  date: string;
  time: string;
  format: string;
  status: InterviewStatus;
  notes?: string[];
};

type BrowserSpeechRecognitionResult = {
  isFinal: boolean;
  0: { transcript: string };
};

type BrowserSpeechRecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
};

type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type BrowserSpeechRecognitionConstructor = {
  new (): BrowserSpeechRecognition;
  available?: (options: { langs: string[]; processLocally: boolean }) => Promise<"available" | "downloadable" | "unavailable">;
  install?: (options: { langs: string[] }) => Promise<boolean>;
};

type BrowserSpeechRecognitionWindow = Window & {
  SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
};

type DialogKind =
  | "candidate"
  | "job"
  | "interview"
  | "candidate-actions"
  | "job-actions"
  | "interview-details"
  | "screening-settings"
  | "voice-settings"
  | "profile"
  | "workspace"
  | "help"
  | "notifications"
  | "call";

type DialogState = {
  kind: DialogKind;
  candidate?: Candidate;
  job?: Job;
  interview?: Interview;
  message?: string;
};

const initialCandidates: Candidate[] = [
  { id: "c-1", name: "Olivia Rhye", role: "Senior Product Designer", email: "olivia@example.com", initials: "OR", color: "lilac", score: 94, stage: "Interview", date: "Today, 10:42 AM" },
  { id: "c-2", name: "Phoenix Baker", role: "Frontend Engineer", email: "phoenix@example.com", initials: "PB", color: "peach", score: 88, stage: "Screening", date: "Today, 9:18 AM" },
  { id: "c-3", name: "Lana Steiner", role: "Product Manager", email: "lana@example.com", initials: "LS", color: "mint", score: 82, stage: "New", date: "Yesterday" },
  { id: "c-4", name: "Demi Wilkinson", role: "Senior Product Designer", email: "demi@example.com", initials: "DW", color: "rose", score: 79, stage: "Interview", date: "Yesterday" },
  { id: "c-5", name: "Candice Wu", role: "Data Analyst", email: "candice@example.com", initials: "CW", color: "blue", score: 76, stage: "Screening", date: "Oct 24, 2024" },
];

const initialJobs: Job[] = [
  { id: "j-1", title: "Senior Product Designer", team: "Design", location: "Remote · US", candidates: 48, status: "Active", color: "purple" },
  { id: "j-2", title: "Frontend Engineer", team: "Engineering", location: "New York, NY", candidates: 36, status: "Active", color: "blue" },
  { id: "j-3", title: "Product Manager", team: "Product", location: "Remote · US", candidates: 27, status: "Active", color: "orange" },
  { id: "j-4", title: "Data Analyst", team: "Data", location: "Austin, TX", candidates: 19, status: "Active", color: "green" },
];

const todayISO = (() => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
})();
const tomorrowISO = (() => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
})();

const initialInterviews: Interview[] = [
  { id: "i-1", candidate: "Olivia Rhye", role: "Product Designer", date: todayISO, time: "10:30", format: "Video interview", status: "Completed" },
  { id: "i-2", candidate: "Phoenix Baker", role: "Frontend Engineer", date: todayISO, time: "13:00", format: "AI screening", status: "No-show" },
  { id: "i-3", candidate: "Demi Wilkinson", role: "Product Designer", date: tomorrowISO, time: "15:30", format: "Video interview", status: "Scheduled" },
];

const navGroups = [
  {
    label: "WORKSPACE",
    items: [
      { name: "Overview" as Page, icon: LayoutDashboard },
      { name: "Candidates" as Page, icon: UsersRound },
      { name: "Jobs" as Page, icon: BriefcaseBusiness },
      { name: "AI screening" as Page, icon: Sparkles },
      { name: "Interviews" as Page, icon: CalendarDays },
    ],
  },
  {
    label: "INTELLIGENCE",
    items: [
      { name: "Voice agent" as Page, icon: AudioLines },
      { name: "Reports" as Page, icon: Activity },
    ],
  },
];

function useSavedState<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    const stored = window.localStorage.getItem(key);
    if (stored === null) return initialValue;
    try {
      return JSON.parse(stored) as T;
    } catch (error) {
      console.error(`Unable to read saved ${key} data.`, error);
      return initialValue;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Unable to save ${key} data.`, error);
    }
  }, [key, value]);
  return [value, setValue] as const;
}

type AssistantRequestMessage = {
  role: "user" | "assistant";
  content: string;
};

async function requestAssistantReply(messages: AssistantRequestMessage[]): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
  } catch {
    throw new Error("The AI service is unavailable. Start the FastAPI backend and configure OPENAI_API_KEY.");
  }
  let result: unknown;
  const body = await response.text();
  if (body.trim()) {
    try {
      result = JSON.parse(body) as unknown;
    } catch {
      throw new Error(`The AI service returned a non-JSON response (HTTP ${response.status}). Check that the backend is running and configured.`);
    }
  }
  const detail = result && typeof result === "object" && "detail" in result && typeof result.detail === "string"
    ? result.detail
    : response.status === 500
      ? "The AI backend is not responding. Start FastAPI and configure OPENAI_API_KEY."
      : `The AI assistant could not complete the request (HTTP ${response.status}).`;
  if (!response.ok) throw new Error(detail);
  if (!result || typeof result !== "object" || !("reply" in result) || typeof result.reply !== "string" || !result.reply.trim()) {
    throw new Error("The AI assistant returned an empty response.");
  }
  return result.reply;
}

async function requestAudioTranscription(audio: Blob): Promise<string> {
  const extension = audio.type.includes("mp4")
    ? "mp4"
    : audio.type.includes("mpeg")
      ? "mp3"
      : "webm";
  const formData = new FormData();
  formData.append("file", audio, `candidate-answer.${extension}`);

  let response: Response;
  try {
    response = await fetch("/api/transcribe", { method: "POST", body: formData });
  } catch {
    throw new Error("The transcription service is unavailable. Start the FastAPI backend and configure OPENAI_API_KEY.");
  }

  const body = await response.text();
  let result: unknown;
  if (body.trim()) {
    try {
      result = JSON.parse(body) as unknown;
    } catch {
      throw new Error(`The transcription service returned a non-JSON response (HTTP ${response.status}). Check that the backend is running.`);
    }
  }
  if (!response.ok) {
    const detail = result && typeof result === "object" && "detail" in result && typeof result.detail === "string"
      ? result.detail
      : `Transcription failed (HTTP ${response.status}).`;
    throw new Error(detail);
  }
  if (!result || typeof result !== "object" || !("transcript" in result) || typeof result.transcript !== "string" || !result.transcript.trim()) {
    throw new Error("The transcription service returned an empty transcript.");
  }
  return result.transcript.trim();
}

function getLocalHRReply(question: string, candidates: Candidate[], jobs: Job[], interviews: Interview[]): string | null {
  const normalized = question.toLowerCase();
  const asksForCount = /\b(how many|count|number|total)\b/.test(normalized);
  const asksForDetails = /\b(show|list|who|which|details?|all|data|names?|records?)\b/.test(normalized);
  const isInterviewQuestion = /\binterviews?\b/.test(normalized);
  const isCandidateQuestion = /\b(candidates?|applicants?)\b/.test(normalized);
  const isJobQuestion = /\b(jobs?|positions?)\b/.test(normalized);
  const asksAboutSchedule = /\b(scheduled|upcoming)\b/.test(normalized);
  const asksAboutNoShows = /\b(no.?show|not attend|did not attend|missed|absent)\b/.test(normalized);
  const asksAboutCompletion = /\b(complete|completed|finish|finished)\b/.test(normalized);
  const negatesCompletion = /\b(not|never|incomplete|unfinished|pending)\b/.test(normalized);
  const asksAboutCancelled = /\b(cancelled|canceled)\b/.test(normalized);
  const requestedDate = /\b(tomorrow|next day)\b/.test(normalized)
    ? tomorrowISO
    : /\btoday\b/.test(normalized)
      ? todayISO
      : null;
  const dateLabel = requestedDate
    ? new Date(`${requestedDate}T12:00:00`).toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
    })
    : "";
  const dateInterviews = interviews.filter((interview) => !requestedDate || interview.date === requestedDate);
  const statusOf = (interview: Interview) => interview.status ?? "Scheduled";
  const namedCandidate = candidates.find((candidate) => normalized.includes(candidate.name.toLowerCase()));
  const candidateStage = [...new Set(candidates.map((candidate) => candidate.stage))]
    .find((stage) => normalized.includes(stage.toLowerCase()));
  const matchingJob = jobs.find((job) => normalized.includes(job.title.toLowerCase()));
  const asksForContact = /\b(email|phone|contact)\b/.test(normalized);

  if (matchingJob && asksForCount && isCandidateQuestion) {
    return `${matchingJob.title} has ${matchingJob.candidates} candidate records.`;
  }

  if (namedCandidate && (asksForDetails || asksForContact || /\b(score|stage|role|profile)\b/.test(normalized)) && !requestedDate) {
    const contact = asksForContact
      ? ` Email: ${namedCandidate.email}.${namedCandidate.phone ? ` Phone: ${namedCandidate.phone}.` : ""}`
      : "";
    return `${namedCandidate.name} — ${namedCandidate.role}; stage: ${namedCandidate.stage}; AI score: ${namedCandidate.score}; applied: ${namedCandidate.date}.${contact}`;
  }

  if (isCandidateQuestion && !asksAboutCompletion && !asksAboutNoShows && !asksAboutSchedule) {
    let matchingCandidates = candidates;
    if (candidateStage) matchingCandidates = matchingCandidates.filter((candidate) => candidate.stage === candidateStage);
    if (matchingJob) matchingCandidates = matchingCandidates.filter((candidate) => candidate.role === matchingJob.title);
    if (namedCandidate) matchingCandidates = matchingCandidates.filter((candidate) => candidate.id === namedCandidate.id);
    if (!matchingCandidates.length) return "No candidates match those filters in the workspace.";
    const label = candidateStage ? ` in the ${candidateStage} stage` : matchingJob ? ` for ${matchingJob.title}` : "";
    if (asksForDetails || !asksForCount) {
      const includeContact = asksForContact;
      const records = matchingCandidates.map((candidate) =>
        `${candidate.name} — ${candidate.role}; ${candidate.stage}; score ${candidate.score}; applied ${candidate.date}${includeContact ? `; email ${candidate.email}${candidate.phone ? `; phone ${candidate.phone}` : ""}` : ""}`,
      );
      return `${matchingCandidates.length} candidate${matchingCandidates.length === 1 ? "" : "s"}${label}:\n${records.join("\n")}`;
    }
    return `${matchingCandidates.length} candidate${matchingCandidates.length === 1 ? "" : "s"}${label} in the workspace.`;
  }

  if (isInterviewQuestion || asksAboutNoShows || asksAboutCompletion || asksAboutCancelled || (requestedDate && asksAboutSchedule)) {
    let matchingInterviews = dateInterviews;
    let statusLabel = "";
    if (asksAboutNoShows) {
      matchingInterviews = matchingInterviews.filter((interview) => statusOf(interview) === "No-show");
      statusLabel = "no-show";
    } else if (asksAboutCompletion && negatesCompletion) {
      matchingInterviews = matchingInterviews.filter((interview) => statusOf(interview) !== "Completed");
      statusLabel = "not completed";
    } else if (asksAboutCompletion) {
      matchingInterviews = matchingInterviews.filter((interview) => statusOf(interview) === "Completed");
      statusLabel = "completed";
    } else if (asksAboutCancelled) {
      matchingInterviews = matchingInterviews.filter((interview) => statusOf(interview) === "Cancelled");
      statusLabel = "cancelled";
    } else if (asksAboutSchedule || requestedDate) {
      matchingInterviews = matchingInterviews.filter((interview) => statusOf(interview) === "Scheduled");
      statusLabel = "scheduled";
    }

    const records = matchingInterviews.map((interview) => {
      const date = new Date(`${interview.date}T12:00:00`);
      const formattedDate = Number.isNaN(date.getTime())
        ? interview.date
        : date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
      const notes = /\b(notes?|responses?|answers?|transcripts?)\b/.test(normalized) && interview.notes?.length
        ? `; notes: ${interview.notes.join(" | ")}`
        : "";
      return `${interview.candidate} — ${interview.role}; ${formattedDate} at ${formatTime(interview.time)}; ${interview.format}; ${statusOf(interview)}${notes}`;
    });

    if (asksForCount || asksForDetails || requestedDate || statusLabel) {
      const label = statusLabel ? `${statusLabel} ` : "";
      const dateText = dateLabel ? ` for ${dateLabel}` : "";
      return `${matchingInterviews.length} ${label}interview${matchingInterviews.length === 1 ? "" : "s"}${dateText}.${records.length ? `\n${records.join("\n")}` : ""}`;
    }
    const scheduled = interviews.filter((interview) => statusOf(interview) === "Scheduled").length;
    const completed = interviews.filter((interview) => interview.status === "Completed").length;
    const noShows = interviews.filter((interview) => interview.status === "No-show").length;
    const cancelled = interviews.filter((interview) => interview.status === "Cancelled").length;
    return `There are ${interviews.length} interview records: ${scheduled} scheduled, ${completed} completed, ${noShows} no-shows, and ${cancelled} cancelled.`;
  }

  if (isJobQuestion) {
    let matchingJobs = jobs;
    const requestedStatus = ["active", "paused", "closed"].find((status) => normalized.includes(status));
    if (requestedStatus) matchingJobs = matchingJobs.filter((job) => job.status.toLowerCase() === requestedStatus);
    if (matchingJob) matchingJobs = matchingJobs.filter((job) => job.id === matchingJob.id);
    if (!matchingJobs.length) return "No jobs match those filters in the workspace.";
    if (asksForDetails || !asksForCount) {
      const records = matchingJobs.map((job) =>
        `${job.title} — ${job.status}; team: ${job.team}; location: ${job.location}; candidates: ${job.candidates}`,
      );
      return `${matchingJobs.length} job${matchingJobs.length === 1 ? "" : "s"}:\n${records.join("\n")}`;
    }
    return `${matchingJobs.length} job${matchingJobs.length === 1 ? "" : "s"}${requestedStatus ? ` ${requestedStatus}` : ""} in the workspace.`;
  }

  if (/\b(summary|overview|all data|dashboard)\b/.test(normalized)) {
    const completed = interviews.filter((interview) => interview.status === "Completed").length;
    const noShows = interviews.filter((interview) => interview.status === "No-show").length;
    const scheduled = interviews.filter((interview) => statusOf(interview) === "Scheduled").length;
    const activeJobs = jobs.filter((job) => job.status === "Active").length;
    return `Workspace summary: ${candidates.length} candidates, ${activeJobs} active jobs, and ${interviews.length} interviews (${scheduled} scheduled, ${completed} completed, ${noShows} no-shows).`;
  }
  if (/^(hi|hello|hey)[\s!.?]*$/.test(normalized.trim())) {
    return "Hello! I can help with interview, candidate, and job counts. Ask me a question.";
  }
  return null;
}

function App() {
  const [page, setPage] = useState<Page>("Overview");
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [agentActive, setAgentActive] = useSavedState("chromosis:voice-active", true);
  const [toast, setToast] = useState("");
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [activeInterview, setActiveInterview] = useState<Interview | null>(null);
  const [teamChatMessages, setTeamChatMessages] = useSavedState<TeamChatMessage[]>("hr-recruitment:team-chat", []);
  const [teamChatOpen, setTeamChatOpen] = useState(false);
  const [assistantChatMessages, setAssistantChatMessages] = useSavedState<AssistantChatMessage[]>("hr-recruitment:assistant-chat", []);
  const [assistantChatOpen, setAssistantChatOpen] = useState(false);
  const [screeningThreshold, setScreeningThreshold] = useSavedState("chromosis:screening-threshold", 80);
  const [candidateData, setCandidateData] = useSavedState("chromosis:candidates", initialCandidates);
  const [jobData, setJobData] = useSavedState("chromosis:jobs", initialJobs);
  const [interviewData, setInterviewData] = useSavedState("chromosis:interviews", initialInterviews);
  const [workspaceName, setWorkspaceName] = useSavedState("chromosis:workspace-name", "Northstar Labs");
  const [profileName, setProfileName] = useSavedState("chromosis:profile-name", "Suchi");
  const [voiceGreeting, setVoiceGreeting] = useSavedState("chromosis:voice-greeting", "Hello, thanks for applying.");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profileName === "Sarah Chen" || profileName.toLowerCase() === "suchitra") setProfileName("Suchi");
  }, [profileName, setProfileName]);

  useEffect(() => {
    setInterviewData((items) => items.map((interview) => {
      if (interview.status) return interview;
      const status: InterviewStatus = interview.id === "i-1" ? "Completed" : interview.id === "i-2" ? "No-show" : "Scheduled";
      const date = interview.id === "i-3" ? tomorrowISO : interview.date;
      return { ...interview, status, date };
    }));
  }, [setInterviewData]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") {
        setDialog(null);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const filteredCandidates = useMemo(
    () =>
      candidateData.filter((candidate) =>
        `${candidate.name} ${candidate.role} ${candidate.stage}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [candidateData, query],
  );

  const notify = (message: string) => {
    setToast(message);
  };

  const appendTeamMessage = (sender: string, text: string) => {
    setTeamChatMessages((messages) => [...messages, {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      sender,
      text,
      sentAt: new Date().toISOString(),
    }]);
  };

  const sendTeamMessage = async (text: string) => {
    appendTeamMessage(profileName, text);
    const localReply = getLocalHRReply(text, candidateData, jobData, interviewData);
    if (localReply) {
      appendTeamMessage("HR AI Assistant", localReply);
      return;
    }

    try {
      const reply = await requestAssistantReply([{ role: "user", content: text }]);
      appendTeamMessage("HR AI Assistant", reply);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "The assistant service could not be reached.";
      appendTeamMessage("HR AI Assistant", `I couldn't answer that just now. ${detail}`);
    }
  };

  const openInterviewRoom = (interview: Interview) => {
    setDialog(null);
    setPage("Interviews");
    setActiveInterview(interview);
  };

  const finishInterviewRoom = (answers?: string[]) => {
    if (!activeInterview) return;
    setInterviewData((items) => items.map((interview) => interview.id === activeInterview.id ? { ...interview, status: "Completed", notes: answers ?? interview.notes } : interview));
    setActiveInterview(null);
    notify(`${activeInterview.candidate}'s interview marked completed.`);
  };

  const saveInterviewAnswers = (answers: string[]) => {
    if (!activeInterview) return;
    setInterviewData((items) => items.map((interview) => interview.id === activeInterview.id ? { ...interview, notes: answers } : interview));
  };

  const exportRows = (filename: string, rows: Record<string, string | number>[]) => {
    const columns = Object.keys(rows[0] ?? {});
    if (!columns.length) {
      notify("There is no data to export.");
      return;
    }
    const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [columns.map(escape).join(","), ...rows.map((row) => columns.map((column) => escape(row[column])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`${filename} downloaded.`);
  };

  const submitDialog = (values: Record<string, string>) => {
    if (!dialog) return;
    if (dialog.kind === "candidate") {
      const name = values.name.trim();
      if (!name || !values.role.trim() || !values.email.trim()) return;
      const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
      setCandidateData((items) => [{ id: `c-${Date.now()}`, name, role: values.role.trim(), email: values.email.trim(), phone: values.phone.trim() || undefined, initials, color: "lilac", score: 0, stage: "New", date: "Just now" }, ...items]);
      notify(`${name} added to candidates.`);
    } else if (dialog.kind === "job") {
      const title = values.title.trim();
      if (!title || !values.team.trim() || !values.location.trim()) return;
      setJobData((items) => [{ id: `j-${Date.now()}`, title, team: values.team.trim(), location: values.location.trim(), candidates: 0, status: "Active", color: "purple" }, ...items]);
      notify(`${title} job created.`);
    } else if (dialog.kind === "interview") {
      const selected = candidateData.find((candidate) => candidate.id === values.candidateId);
      if (!selected || !values.date || !values.time) return;
      setInterviewData((items) => [{ id: `i-${Date.now()}`, candidate: selected.name, role: selected.role, date: values.date, time: values.time, format: values.format, status: "Scheduled" }, ...items]);
      notify(`Interview scheduled with ${selected.name}.`);
    } else if (dialog.kind === "interview-details" && dialog.interview) {
      const status = values.status;
      if (status !== "Scheduled" && status !== "Completed" && status !== "No-show" && status !== "Cancelled") return;
      setInterviewData((items) => items.map((interview) => interview.id === dialog.interview?.id ? { ...interview, status } : interview));
      notify(`${dialog.interview.candidate}'s interview marked ${status.toLowerCase()}.`);
    } else if (dialog.kind === "candidate-actions" && dialog.candidate) {
      setCandidateData((items) => items.map((candidate) => candidate.id === dialog.candidate?.id ? { ...candidate, stage: values.stage } : candidate));
      notify(`${dialog.candidate.name} moved to ${values.stage}.`);
    } else if (dialog.kind === "job-actions" && dialog.job) {
      setJobData((items) => items.map((job) => job.id === dialog.job?.id ? { ...job, status: values.status } : job));
      notify(`${dialog.job.title} is now ${values.status.toLowerCase()}.`);
    } else if (dialog.kind === "workspace") {
      setWorkspaceName(values.name.trim() || workspaceName);
      notify("Workspace updated.");
    } else if (dialog.kind === "profile") {
      setProfileName(values.name.trim() || profileName);
      notify("Profile updated.");
    } else if (dialog.kind === "voice-settings") {
      setVoiceGreeting(values.greeting.trim());
      notify("Voice agent settings saved.");
    } else if (dialog.kind === "screening-settings") {
      setScreeningThreshold(Number(values.threshold));
      notify(`Screening match threshold set to ${values.threshold}%.`);
    }
    setDialog(null);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><AudioLines size={21} strokeWidth={2.5} /></div>
          <span>HR Recruitment</span>
          <button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={19} /></button>
        </div>
        <button className="workspace-switcher" onClick={() => setDialog({ kind: "workspace", message: workspaceName })}>
          <div className="workspace-avatar">N</div>
          <div className="workspace-copy"><strong>{workspaceName}</strong><span>Free plan</span></div>
          <ChevronDown size={16} />
        </button>
        <div className="sidebar-nav">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-label">{group.label}</p>
              {group.items.map(({ name, icon: Icon }) => (
                <button
                  className={`nav-item ${page === name ? "active" : ""}`}
                  key={name}
                  onClick={() => { setPage(name); setMenuOpen(false); setActiveInterview(null); }}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{name}</span>
                  {name === "Candidates" && <span className="nav-count">{candidateData.length}</span>}
                  {name === "Jobs" && <span className="nav-count">{jobData.length}</span>}
                  {name === "Interviews" && <span className="nav-count">{interviewData.length}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon"><Sparkles size={16} /></div>
            <strong>Unlock more with Pro</strong>
            <p>Get unlimited AI screenings and more.</p>
            <button onClick={() => setDialog({ kind: "help", message: "Plan billing is not connected in this demo." })}>Explore plans <ArrowRight size={14} /></button>
          </div>
          <button className="nav-item support-item" onClick={() => setDialog({ kind: "help" })}><CircleHelp size={18} /><span>Help & support</span></button>
          <button className="profile-button" onClick={() => setDialog({ kind: "profile", message: profileName })}>
            <div className="profile-avatar">SC</div>
            <div className="profile-copy"><strong>{profileName}</strong><span>HR Manager</span></div>
            <MoreHorizontal size={19} />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={21} /></button>
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={15} /><strong>{page}</strong></div>
          <div className="topbar-actions">
            <label className="global-search"><Search size={17} /><input ref={searchRef} placeholder="Search candidates..." value={query} onChange={(event) => { setQuery(event.target.value); if (event.target.value) setPage("Candidates"); }} /><kbd>⌘ K</kbd></label>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setDialog({ kind: "notifications" })}><Bell size={18} /><i /></button>
            <div className="topbar-divider" />
            <button className="help-link" onClick={() => setDialog({ kind: "help" })}><CircleHelp size={17} /><span>Help</span></button>
          </div>
        </header>
        <div className="page-content">
          {page === "Overview" && <Overview candidates={candidateData} jobs={jobData} interviews={interviewData} profileName={profileName} onNavigate={setPage} onNotify={notify} onOpenDialog={setDialog} onExport={() => exportRows("hiring-report.csv", candidateData)} />}
          {page === "Candidates" && <CandidatesPage filtered={filteredCandidates} query={query} candidates={candidateData} onOpenDialog={setDialog} onExport={() => exportRows("candidates.csv", candidateData)} />}
          {page === "Jobs" && <JobsPage jobs={jobData} onOpenDialog={setDialog} onExport={() => exportRows("jobs.csv", jobData)} />}
          {page === "AI screening" && <ScreeningPage candidates={candidateData} threshold={screeningThreshold} onNotify={notify} onOpenDialog={setDialog} />}
          {page === "Interviews" && (activeInterview
            ? <InterviewRoom interview={activeInterview} candidate={candidateData.find((candidate) => candidate.name === activeInterview.candidate)} onClose={() => setActiveInterview(null)} onComplete={finishInterviewRoom} onAnswersChange={saveInterviewAnswers} />
            : <InterviewsPage candidates={candidateData} interviews={interviewData} onOpenDialog={setDialog} />)}
          {page === "Voice agent" && <VoicePage active={agentActive} setActive={setAgentActive} onNotify={notify} onOpenDialog={setDialog} greeting={voiceGreeting} />}
          {page === "Reports" && <ReportsPage candidates={candidateData} onExport={() => exportRows("hiring-report.csv", candidateData)} />}
        </div>
      </main>
      {teamChatOpen && <TeamChat messages={teamChatMessages} sender={profileName} onSend={sendTeamMessage} onClose={() => setTeamChatOpen(false)} />}
      <button className={`team-chat-launcher ${teamChatOpen ? "is-open" : ""}`} aria-label={teamChatOpen ? "Close HR team chat" : "Open HR team chat"} aria-expanded={teamChatOpen} onClick={() => { setAssistantChatOpen(false); setTeamChatOpen((open) => !open); }}>
        {teamChatOpen ? <X size={19} /> : <MessageCircle size={19} />}
        <span>{teamChatOpen ? "Close chat" : "HR team chat"}</span>
      </button>
      {assistantChatOpen && <AIAssistantChat messages={assistantChatMessages} candidates={candidateData} jobs={jobData} interviews={interviewData} onMessagesChange={setAssistantChatMessages} onClose={() => setAssistantChatOpen(false)} />}
      <button className={`ai-chat-launcher ${assistantChatOpen ? "is-open" : ""}`} aria-label={assistantChatOpen ? "Close AI assistant" : "Open AI assistant"} aria-expanded={assistantChatOpen} onClick={() => { setTeamChatOpen(false); setAssistantChatOpen((open) => !open); }}>
        {assistantChatOpen ? <X size={19} /> : <Bot size={19} />}
        <span>{assistantChatOpen ? "Close assistant" : "Ask AI"}</span>
      </button>
      {toast && <div className="toast"><Check size={17} />{toast}</div>}
      {dialog && <AppDialog key={`${dialog.kind}-${dialog.candidate?.id ?? dialog.job?.id ?? dialog.interview?.id ?? ""}`} dialog={dialog} candidates={candidateData} onClose={() => setDialog(null)} onSubmit={submitDialog} onEnterRoom={openInterviewRoom} />}
    </div>
  );
}

function TeamChat({ messages, sender, onSend, onClose }: { messages: TeamChatMessage[]; sender: string; onSend: (text: string) => Promise<void>; onClose: () => void }) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const submitMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setDraft("");
    setSending(true);
    try {
      await onSend(text);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="team-chat-panel" aria-label="HR team chat">
      <header className="team-chat-header">
        <div className="team-chat-icon"><UsersRound size={17} /></div>
        <div className="team-chat-title"><strong>HR Team chat</strong><span>All HR team members</span></div>
        <button className="icon-button" onClick={onClose} aria-label="Close chat"><X size={17} /></button>
      </header>
      <div className="team-chat-notice ai-chat-notice">Ask about hiring counts here. Other questions use the configured AI service; avoid sensitive candidate details.</div>
      <div className="team-chat-messages" role="log" aria-live="polite">
        {messages.length === 0
          ? <p className="team-chat-empty">No messages yet. Send the first update to your HR team.</p>
          : messages.map((message) => (
            <article className={`team-chat-message ${message.sender === sender ? "own-message" : ""}`} key={message.id}>
              <div><strong>{message.sender}</strong><time>{new Date(message.sentAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</time></div>
              <p>{message.text}</p>
            </article>
          ))}
        {sending && <p className="ai-chat-pending" role="status">HR AI Assistant is responding…</p>}
        <div ref={messagesEndRef} />
      </div>
      <form className="team-chat-compose" onSubmit={submitMessage}>
        <textarea
          aria-label="Message to HR team"
          rows={2}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Ask HR or the AI assistant…"
        />
        <button className="primary-button" type="submit" disabled={!draft.trim() || sending} aria-label="Send message">
          <Send size={15} />
        </button>
      </form>
    </section>
  );
}

function AIAssistantChat({ messages, candidates, jobs, interviews, onMessagesChange, onClose }: { messages: AssistantChatMessage[]; candidates: Candidate[]; jobs: Job[]; interviews: Interview[]; onMessagesChange: React.Dispatch<React.SetStateAction<AssistantChatMessage[]>>; onClose: () => void }) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const submitMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    const userMessage: AssistantChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      role: "user",
      text,
      sentAt: new Date().toISOString(),
    };
    const conversation = [...messages, userMessage].slice(-20);
    onMessagesChange(conversation);
    setDraft("");
    setError("");
    setSending(true);

    try {
      const localReply = getLocalHRReply(text, candidates, jobs, interviews);
      const reply = localReply ?? await requestAssistantReply(conversation.map(({ role, text: content }) => ({ role, content })));
      onMessagesChange((current) => [...current, {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        role: "assistant",
        text: reply,
        sentAt: new Date().toISOString(),
      }]);
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : "Unable to reach the AI assistant. Check that the backend is running and try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="team-chat-panel ai-assistant-panel" aria-label="AI recruitment assistant">
      <header className="team-chat-header">
        <div className="team-chat-icon"><Bot size={17} /></div>
        <div className="team-chat-title"><strong>AI Recruitment Assistant</strong><span>Powered by ChatGPT</span></div>
        <button className="icon-button" onClick={onClose} aria-label="Close AI assistant"><X size={17} /></button>
      </header>
      <div className="team-chat-notice ai-chat-notice">Questions are sent to the configured AI provider. Avoid including sensitive candidate information.</div>
      <div className="team-chat-messages" role="log" aria-live="polite">
        {messages.length === 0
          ? <p className="team-chat-empty">Ask a question about recruitment or using this platform.</p>
          : messages.map((message) => (
            <article className={`team-chat-message ${message.role === "user" ? "own-message" : ""}`} key={message.id}>
              <div><strong>{message.role === "user" ? "You" : "HR Assistant"}</strong><time>{new Date(message.sentAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</time></div>
              <p>{message.text}</p>
            </article>
          ))}
        {sending && <p className="ai-chat-pending" role="status">HR Assistant is responding…</p>}
        <div ref={messagesEndRef} />
      </div>
      {error && <p className="ai-chat-error" role="alert">{error}</p>}
      <form className="team-chat-compose" onSubmit={submitMessage}>
        <textarea
          aria-label="Ask the AI assistant"
          rows={2}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Ask an HR question…"
        />
        <button className="primary-button" type="submit" disabled={!draft.trim() || sending} aria-label="Send question to AI">
          <Send size={15} />
        </button>
      </form>
    </section>
  );
}

type DialogField = {
  name: string;
  label: string;
  type: "text" | "email" | "date" | "time" | "select" | "textarea";
  required?: boolean;
  options?: { label: string; value: string }[];
};

function AppDialog({ dialog, candidates, onClose, onSubmit, onEnterRoom }: { dialog: DialogState; candidates: Candidate[]; onClose: () => void; onSubmit: (values: Record<string, string>) => void; onEnterRoom: (interview: Interview) => void }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const today = todayISO;
  const fields: DialogField[] = dialog.kind === "candidate"
    ? [{ name: "name", label: "Full name", type: "text", required: true }, { name: "email", label: "Email address", type: "email", required: true }, { name: "phone", label: "Phone number (optional)", type: "text" }, { name: "role", label: "Role", type: "text", required: true }]
    : dialog.kind === "job"
      ? [{ name: "title", label: "Job title", type: "text", required: true }, { name: "team", label: "Team", type: "text", required: true }, { name: "location", label: "Location", type: "text", required: true }]
      : dialog.kind === "interview"
        ? [{ name: "candidateId", label: "Candidate", type: "select", required: true, options: candidates.filter((candidate) => candidate.stage !== "Archived").map((candidate) => ({ label: `${candidate.name} · ${candidate.role}`, value: candidate.id })) }, { name: "date", label: "Date", type: "date", required: true }, { name: "time", label: "Time", type: "time", required: true }, { name: "format", label: "Interview type", type: "select", required: true, options: [{ label: "Video interview", value: "Video interview" }, { label: "AI screening", value: "AI screening" }, { label: "Phone interview", value: "Phone interview" }] }]
        : dialog.kind === "candidate-actions" && dialog.candidate
          ? [{ name: "stage", label: "Move candidate to", type: "select", required: true, options: ["New", "Screening", "Interview", "Offer", "Hired", "Archived"].map((stage) => ({ label: stage, value: stage })) }]
          : dialog.kind === "job-actions" && dialog.job
            ? [{ name: "status", label: "Job status", type: "select", required: true, options: ["Active", "Paused", "Closed"].map((status) => ({ label: status, value: status })) }]
            : dialog.kind === "interview-details" && dialog.interview
              ? [{ name: "status", label: "Interview outcome", type: "select", required: true, options: ["Scheduled", "Completed", "No-show", "Cancelled"].map((status) => ({ label: status, value: status })) }]
            : dialog.kind === "screening-settings"
              ? [{ name: "threshold", label: "Minimum match score", type: "select", required: true, options: ["60", "70", "80", "90"].map((score) => ({ label: `${score}%`, value: score })) }]
              : dialog.kind === "voice-settings"
                ? [{ name: "greeting", label: "Candidate greeting", type: "textarea", required: true }]
                : dialog.kind === "workspace"
                  ? [{ name: "name", label: "Workspace name", type: "text", required: true }]
                  : dialog.kind === "profile"
                    ? [{ name: "name", label: "Display name", type: "text", required: true }]
                    : [];
  const titles: Record<DialogKind, string> = {
    candidate: "Add candidate",
    job: "Create a job",
    interview: "Schedule an interview",
    "candidate-actions": dialog.candidate?.name ?? "Update candidate",
    "job-actions": dialog.job?.title ?? "Update job",
    "interview-details": dialog.interview?.candidate ?? "Interview details",
    "screening-settings": "Screening preferences",
    "voice-settings": "Voice agent settings",
    profile: "Your profile",
    workspace: "Workspace settings",
    help: "Help & support",
    notifications: "Notifications",
    call: `${dialog.message ?? "Candidate"} · call summary`,
  };
  const descriptions: Partial<Record<DialogKind, string>> = {
    candidate: "Add a candidate to your local hiring workspace.",
    job: "Create an open role and start tracking applicants.",
    interview: "Add an interview to the schedule.",
    "candidate-actions": "Update this candidate’s stage in the hiring pipeline.",
    "job-actions": "Update this job’s status.",
    "interview-details": dialog.interview
      ? `${dialog.interview.role} · ${dialog.interview.format} · ${new Date(`${dialog.interview.date}T${dialog.interview.time}`).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`
      : "Scheduled interview details.",
    "screening-settings": "Choose the match threshold for your screening workflow.",
    "voice-settings": "Update the opening line used by the voice agent.",
    profile: "Update the name shown to your team.",
    workspace: "Manage your workspace details.",
  };
  const initialValues: Record<string, string> = dialog.kind === "candidate-actions"
    ? { stage: dialog.candidate?.stage ?? "New" }
    : dialog.kind === "job-actions"
      ? { status: dialog.job?.status ?? "Active" }
      : dialog.kind === "interview-details"
        ? { status: dialog.interview?.status ?? "Scheduled" }
      : dialog.kind === "interview"
        ? { candidateId: candidates[0]?.id ?? "", date: today, time: "10:00", format: "Video interview" }
        : dialog.kind === "workspace"
          ? { name: dialog.message ?? "Northstar Labs" }
          : dialog.kind === "profile"
            ? { name: dialog.message ?? "Suchi" }
            : dialog.kind === "voice-settings"
              ? { greeting: dialog.message ?? "Hello, thanks for applying." }
              : dialog.kind === "screening-settings"
                ? { threshold: dialog.message ?? "80" }
                : {};
  useEffect(() => setValues(initialValues), [dialog]);

  const informational = dialog.kind === "help" || dialog.kind === "notifications" || dialog.kind === "call";
  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-heading"><div><h2 id="dialog-title">{titles[dialog.kind]}</h2><p>{descriptions[dialog.kind] ?? ""}</p></div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button></div>
        {informational ? (
          <div className="dialog-info">
            {dialog.kind === "help" && <><p>{dialog.message ?? "Use the sidebar to switch between candidates, jobs, screening, interviews, and reports."}</p><p>Changes are saved locally in this browser. Connect your API to share live data across your team.</p></>}
            {dialog.kind === "notifications" && <><p className="notification-entry"><span className="live-dot" />Your workspace is up to date.</p><p>No new candidate or interview alerts.</p></>}
            {dialog.kind === "call" && <><p>Call recording playback isn’t connected in this demo. You can review this sample screening summary:</p><ul><li>Candidate introduced their recent experience and role interests.</li><li>Skills and availability were captured for recruiter review.</li><li>Review the candidate record before making a hiring decision.</li></ul></>}
            <div className="dialog-footer"><button className="primary-button" onClick={onClose}>Done</button></div>
          </div>
        ) : (
          <>
          {dialog.kind === "interview-details" && dialog.interview?.notes && <div className="interview-notes"><strong>Interview responses</strong>{dialog.interview.notes.map((note, index) => <p key={`${index}-${note}`}><b>Q{index + 1}.</b> {note}</p>)}</div>}
          <form onSubmit={(event) => { event.preventDefault(); onSubmit(values); }}>
            <div className="dialog-fields">{fields.map((field) => <label className="dialog-field" key={field.name}><span>{field.label}</span>{field.type === "select" ? <select required={field.required} value={values[field.name] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}>{field.options?.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select> : field.type === "textarea" ? <textarea required={field.required} rows={3} value={values[field.name] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} /> : <input required={field.required} type={field.type} value={values[field.name] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} />}</label>)}</div>
            <div className="dialog-footer">{dialog.kind === "interview-details" && dialog.interview && <button type="button" className="secondary-button room-open-button" onClick={() => { if (dialog.interview) onEnterRoom(dialog.interview); }}>Open in website</button>}<button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">{dialog.kind === "candidate" ? "Add candidate" : dialog.kind === "job" ? "Create job" : dialog.kind === "interview" ? "Schedule interview" : dialog.kind === "interview-details" ? "Update outcome" : "Save changes"}</button></div>
          </form>
          </>
        )}
      </section>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, children }: { eyebrow?: string; title: string; description: string; children?: React.ReactNode }) {
  return (
    <div className="page-heading">
      <div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1><p className="page-description">{description}</p></div>
      {children && <div className="heading-actions">{children}</div>}
    </div>
  );
}

function PrimaryButton({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return <button className="primary-button" onClick={onClick}><Plus size={17} />{children}</button>;
}

function InterviewCountCards({ interviews }: { interviews: Interview[] }) {
  const completed = interviews.filter((interview) => (interview.status ?? "Scheduled") === "Completed").length;
  const tomorrow = interviews.filter((interview) => interview.date === tomorrowISO && (interview.status ?? "Scheduled") === "Scheduled").length;
  const noShows = interviews.filter((interview) => (interview.status ?? "Scheduled") === "No-show").length;
  return (
    <section className="interview-count-grid" aria-label="Interview counts">
      <div className="interview-count-card completed-count"><span>Completed interviews</span><strong>{completed}</strong><small>Marked completed</small></div>
      <div className="interview-count-card tomorrow-count"><span>Scheduled tomorrow</span><strong>{tomorrow}</strong><small>{new Date(`${tomorrowISO}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</small></div>
      <div className="interview-count-card noshow-count"><span>Did not attend</span><strong>{noShows}</strong><small>No-show records</small></div>
      <div className="interview-count-card total-count"><span>Total interviews</span><strong>{interviews.length}</strong><small>All scheduled and completed</small></div>
    </section>
  );
}

function Overview({ candidates: rows, jobs, interviews, profileName, onNavigate, onNotify, onOpenDialog, onExport }: { candidates: Candidate[]; jobs: Job[]; interviews: Interview[]; profileName: string; onNavigate: (page: Page) => void; onNotify: (message: string) => void; onOpenDialog: (dialog: DialogState) => void; onExport: () => void }) {
  const [period, setPeriod] = useState("Last 30 days");
  const [greeting, setGreeting] = useState(() => getIndiaGreeting());

  useEffect(() => {
    const updateGreeting = () => setGreeting(getIndiaGreeting());
    const timer = window.setInterval(updateGreeting, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <PageHeading eyebrow={new Intl.DateTimeFormat("en-IN", { weekday: "long", month: "long", day: "numeric", timeZone: "Asia/Kolkata" }).format(new Date()).toUpperCase()} title={`${greeting}, ${profileName.split(" ")[0]} 👋`} description="Here’s what’s happening with your hiring pipeline today.">
        <button className="secondary-button" onClick={onExport}><ArrowDown size={16} /> Export report</button>
        <PrimaryButton onClick={() => onOpenDialog({ kind: "job" })}>Create job</PrimaryButton>
      </PageHeading>
      <section className="metrics-grid">
        <MetricCard title="Active candidates" value={String(rows.filter((candidate) => candidate.stage !== "Archived").length)} change="Local" note="workspace total" icon={<UsersRound size={18} />} tone="purple" />
        <MetricCard title="Open positions" value={String(jobs.filter((job) => job.status === "Active").length)} change="Local" note="active jobs" icon={<BriefcaseBusiness size={18} />} tone="blue" />
        <MetricCard title="Interview records" value={String(interviews.length)} change="Local" note="all outcomes" icon={<CalendarDays size={18} />} tone="orange" />
        <MetricCard title="Avg. time to hire" value="18 days" change="-2.4 days" note="vs. last month" icon={<Clock3 size={18} />} tone="green" />
      </section>
      <InterviewCountCards interviews={interviews} />
      <section className="overview-grid">
        <div className="panel pipeline-panel">
          <div className="panel-heading"><div><h2>Hiring pipeline</h2><p>Candidate progress across all open roles</p></div><select className="period-button" aria-label="Hiring pipeline period" value={period} onChange={(event) => setPeriod(event.target.value)}><option>Last 7 days</option><option>Last 30 days</option><option>Last 90 days</option></select></div>
          <div className="pipeline-chart">
            <div className="chart-y-labels"><span>120</span><span>90</span><span>60</span><span>30</span><span>0</span></div>
            <div className="chart-area">
              <div className="chart-gridlines"><i /><i /><i /><i /><i /></div>
              <svg className="chart-svg" viewBox="0 0 640 190" preserveAspectRatio="none" role="img" aria-label="Hiring pipeline candidate trend line chart">
                <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#7958ed" stopOpacity=".16" /><stop offset="100%" stopColor="#7958ed" stopOpacity="0" /></linearGradient></defs>
                <path d="M0 148 C35 142 44 131 80 136 S126 119 160 124 S206 93 240 102 S286 84 320 92 S365 69 400 78 S446 57 480 64 S525 40 560 49 S610 25 640 28 L640 190 L0 190 Z" fill="url(#chartFill)" />
                <path d="M0 148 C35 142 44 131 80 136 S126 119 160 124 S206 93 240 102 S286 84 320 92 S365 69 400 78 S446 57 480 64 S525 40 560 49 S610 25 640 28" fill="none" stroke="#7958ed" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                <path d="M0 161 C35 155 45 148 80 152 S126 143 160 149 S206 135 240 139 S286 124 320 130 S365 112 400 119 S446 105 480 111 S525 91 560 100 S610 80 640 88" fill="none" stroke="#37b77e" strokeWidth="2" strokeDasharray="5 6" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="chart-x-labels"><span>Oct 01</span><span>Oct 05</span><span>Oct 10</span><span>Oct 15</span><span>Oct 20</span><span>Oct 25</span><span>Oct 28</span></div>
            </div>
          </div>
          <div className="chart-legend"><span><i className="legend-purple" />Candidates</span><span><i className="legend-green" />Hires</span></div>
        </div>
        <div className="panel source-panel">
          <div className="panel-heading"><div><h2>Candidate sources</h2><p>Where your talent comes from</p></div>          <button className="more-button" aria-label="More options" onClick={() => onNotify("Candidate source breakdown is shown for the current sample data.")}><MoreHorizontal size={20} /></button></div>
          <div className="source-content"><div className="donut-wrap"><div className="donut"><div className="donut-center"><strong>{rows.length}</strong><span>Total</span></div></div></div>
            <div className="source-legend">
              <SourceItem color="source-purple" name="LinkedIn" value="48%" />
              <SourceItem color="source-blue" name="Referral" value="26%" />
              <SourceItem color="source-orange" name="Careers page" value="18%" />
              <SourceItem color="source-gray" name="Other" value="8%" />
            </div>
          </div>
        </div>
      </section>
      <section className="bottom-grid">
        <div className="panel candidates-panel">
          <div className="panel-heading"><div><h2>Recent candidates <span className="small-count">{rows.length}</span></h2><p>Latest applicants across all positions</p></div><button className="text-button" onClick={() => onNavigate("Candidates")}>View all <ArrowRight size={15} /></button></div>
          <CandidateTable rows={rows.slice(0, 4)} onSelect={(candidate) => onOpenDialog({ kind: "candidate-actions", candidate })} />
        </div>
        <div className="panel interviews-panel">
          <div className="panel-heading"><div><h2>Upcoming interviews</h2><p>Scheduled candidates and outcomes</p></div><button className="more-button" aria-label="Open interview schedule" onClick={() => onNavigate("Interviews")}><MoreHorizontal size={20} /></button></div>
          {interviews.filter((interview) => (interview.status ?? "Scheduled") === "Scheduled" && interview.date >= todayISO).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)).slice(0, 3).map((interview) => {
            const candidate = rows.find((item) => item.name === interview.candidate);
            return <InterviewItem key={interview.id} time={formatTime(interview.time)} name={interview.candidate} role={interview.role} type={interview.format} status={interview.status} initials={candidate?.initials ?? "C"} color={candidate?.color ?? "lilac"} onClick={() => onOpenDialog({ kind: "interview-details", interview })} />;
          })}
          {interviews.filter((interview) => (interview.status ?? "Scheduled") === "Scheduled" && interview.date >= todayISO).length === 0 && <div className="empty-state">No upcoming interviews.</div>}
          <button className="schedule-link" onClick={() => onNavigate("Interviews")}>View calendar <ArrowRight size={15} /></button>
        </div>
      </section>
    </>
  );
}

function getIndiaGreeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Kolkata",
  }).format(now));

  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

function MetricCard({ title, value, change, note, icon, tone }: { title: string; value: string; change: string; note: string; icon: React.ReactNode; tone: string }) {
  return <div className="metric-card"><div className="metric-top"><span>{title}</span><div className={`metric-icon ${tone}`}>{icon}</div></div><strong className="metric-value">{value}</strong><div className="metric-change"><span><ArrowUpRight size={14} />{change}</span>{note}</div><div className={`sparkline ${tone}`}><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div>;
}

function SourceItem({ color, name, value }: { color: string; name: string; value: string }) {
  return <div className="source-row"><span className={`source-dot ${color}`} />{name}<strong>{value}</strong></div>;
}

function Avatar({ initials, color }: { initials: string; color: string }) {
  return <div className={`candidate-avatar ${color}`}>{initials}</div>;
}

function CandidateTable({ rows, onSelect }: { rows: Candidate[]; onSelect?: (candidate: Candidate) => void }) {
  return (
    <div className="table-scroll"><table className="candidate-table"><thead><tr><th>Candidate</th><th>AI score</th><th>Stage</th><th>Applied</th><th /></tr></thead>
      <tbody>{rows.map((candidate) => <tr key={candidate.id}><td><div className="candidate-cell"><Avatar initials={candidate.initials} color={candidate.color} /><div><strong>{candidate.name}</strong><span>{candidate.role}</span></div></div></td><td><span className="score-pill"><Sparkles size={13} />{candidate.score || "—"}</span></td><td><StageBadge stage={candidate.stage} /></td><td className="date-cell">{candidate.date}</td><td><button className="row-more" aria-label={`More options for ${candidate.name}`} onClick={() => onSelect?.(candidate)}><MoreHorizontal size={18} /></button></td></tr>)}</tbody>
    </table></div>
  );
}

function StageBadge({ stage }: { stage: string }) {
  return <span className={`stage-badge ${stage.toLowerCase()}`}><i />{stage}</span>;
}

function InterviewItem({ time, name, role, type, status, initials, color, onClick }: { time: string; name: string; role: string; type: string; status?: InterviewStatus; initials: string; color: string; onClick?: () => void }) {
  return <div className="interview-item"><div className="interview-time">{time}</div><div className="interview-line"><i /></div><Avatar initials={initials} color={color} /><div className="interview-copy"><strong>{name}</strong><span>{role}</span><small>{type}</small><StageBadge stage={status ?? "Scheduled"} /></div><button className="row-more" aria-label={`Open ${name}'s interview`} onClick={onClick}><ArrowUpRight size={16} /></button></div>;
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

function formatInterviewDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function CandidatesPage({ filtered, query, candidates: allCandidates, onOpenDialog, onExport }: { filtered: Candidate[]; query: string; candidates: Candidate[]; onOpenDialog: (dialog: DialogState) => void; onExport: () => void }) {
  const [filter, setFilter] = useState("All candidates");
  const [sort, setSort] = useState("Newest");
  const [role, setRole] = useState("All roles");
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 5;
  const roles = [...new Set(allCandidates.map((candidate) => candidate.role))];
  const matching = filtered
    .filter((candidate) => filter === "Shortlisted" ? candidate.score >= 80 : filter === "Archived" ? candidate.stage === "Archived" : candidate.stage !== "Archived")
    .filter((candidate) => role === "All roles" || candidate.role === role)
    .sort((a, b) => sort === "Name A–Z" ? a.name.localeCompare(b.name) : sort === "Highest AI score" ? b.score - a.score : allCandidates.indexOf(a) - allCandidates.indexOf(b));
  const pageCount = Math.max(1, Math.ceil(matching.length / pageSize));
  const visible = matching.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);
  const selectFilter = (value: string) => { setFilter(value); setPageNumber(1); };
  const selectRole = (value: string) => { setRole(value); setPageNumber(1); };
  return <>
    <PageHeading eyebrow="TALENT POOL" title="Candidates" description="Manage, review, and move candidates through your hiring pipeline."><PrimaryButton onClick={() => onOpenDialog({ kind: "candidate" })}>Add candidate</PrimaryButton></PageHeading>
    <div className="panel list-panel">
      <div className="list-toolbar"><div className="tabs"><button className={filter === "All candidates" ? "selected" : ""} onClick={() => selectFilter("All candidates")}>All candidates <span>{allCandidates.filter((candidate) => candidate.stage !== "Archived").length}</span></button><button className={filter === "Shortlisted" ? "selected" : ""} onClick={() => selectFilter("Shortlisted")}>Shortlisted <span>{allCandidates.filter((candidate) => candidate.score >= 80).length}</span></button><button className={filter === "Archived" ? "selected" : ""} onClick={() => selectFilter("Archived")}>Archived <span>{allCandidates.filter((candidate) => candidate.stage === "Archived").length}</span></button></div><div className="toolbar-actions"><label className="toolbar-select"><Filter size={14} /><select aria-label="Filter by role" value={role} onChange={(event) => selectRole(event.target.value)}><option>All roles</option>{roles.map((item) => <option key={item}>{item}</option>)}</select></label><label className="toolbar-select"><ListFilter size={14} /><select aria-label="Sort candidates" value={sort} onChange={(event) => { setSort(event.target.value); setPageNumber(1); }}><option>Newest</option><option>Name A–Z</option><option>Highest AI score</option></select></label></div></div>
      <div className="table-meta"><span>{query ? `${matching.length} matching candidates` : `Showing ${matching.length} candidates`}</span><button className="text-button" onClick={onExport}><ArrowDown size={15} /> Export</button></div>
      <CandidateTable rows={visible} onSelect={(candidate) => onOpenDialog({ kind: "candidate-actions", candidate })} />
      {visible.length === 0 && <div className="empty-state">No candidates match these filters.</div>}
      <div className="pagination"><span>Showing <strong>{matching.length ? (pageNumber - 1) * pageSize + 1 : 0}–{Math.min(pageNumber * pageSize, matching.length)}</strong> of <strong>{matching.length}</strong> candidates</span><div><button aria-label="Previous page" disabled={pageNumber === 1} onClick={() => setPageNumber((current) => Math.max(1, current - 1))}><ChevronLeft size={17} /></button><span className="page-number">{pageNumber} / {pageCount}</span><button aria-label="Next page" disabled={pageNumber >= pageCount} onClick={() => setPageNumber((current) => Math.min(pageCount, current + 1))}><ChevronRight size={17} /></button></div></div>
    </div>
  </>;
}

function JobsPage({ jobs: allJobs, onOpenDialog, onExport }: { jobs: Job[]; onOpenDialog: (dialog: DialogState) => void; onExport: () => void }) {
  const [filter, setFilter] = useState("All jobs");
  const shownJobs = allJobs.filter((job) => filter === "All jobs" || job.status === filter);
  return <>
    <PageHeading eyebrow="YOUR OPEN ROLES" title="Jobs" description="Create roles and find the right people for your team."><PrimaryButton onClick={() => onOpenDialog({ kind: "job" })}>Create job</PrimaryButton></PageHeading>
    <div className="job-summary"><div><span>Active jobs</span><strong>{allJobs.filter((job) => job.status === "Active").length}</strong></div><div><span>Total applicants</span><strong>{allJobs.reduce((total, job) => total + job.candidates, 0)}</strong></div><div><span>Avg. applicants per role</span><strong>{allJobs.length ? (allJobs.reduce((total, job) => total + job.candidates, 0) / allJobs.length).toFixed(1) : "0.0"}</strong></div></div>
    <div className="panel list-panel"><div className="list-toolbar"><div className="tabs">{["All jobs", "Active", "Paused", "Closed"].map((item) => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>{item} <span>{item === "All jobs" ? allJobs.length : allJobs.filter((job) => job.status === item).length}</span></button>)}</div><div className="toolbar-actions"><button className="secondary-button compact" onClick={onExport}><ArrowDown size={14} />Export</button></div></div>
      <div className="table-scroll"><table className="candidate-table jobs-table"><thead><tr><th>Job title</th><th>Team</th><th>Location</th><th>Candidates</th><th>Status</th><th /></tr></thead><tbody>{shownJobs.map((job) => <tr key={job.id}><td><div className="job-title-cell"><div className={`job-icon ${job.color}`}><BriefcaseBusiness size={17} /></div><div><strong>{job.title}</strong><span>Full-time · Posted 2 weeks ago</span></div></div></td><td>{job.team}</td><td>{job.location}</td><td><span className="applicant-count"><UsersRound size={15} />{job.candidates}</span></td><td><span className={`stage-badge ${job.status.toLowerCase()}`}><i />{job.status}</span></td><td><button className="row-more" aria-label={`Manage ${job.title}`} onClick={() => onOpenDialog({ kind: "job-actions", job })}><MoreHorizontal size={18} /></button></td></tr>)}</tbody></table></div>
      {shownJobs.length === 0 && <div className="empty-state">No jobs in this category.</div>}
      <div className="pagination"><span>Showing <strong>{shownJobs.length ? `1–${shownJobs.length}` : "0"}</strong> of <strong>{shownJobs.length}</strong> jobs</span><div><span className="page-number">1 / 1</span></div></div>
    </div>
  </>;
}

function ScreeningPage({ candidates: rows, threshold, onNotify, onOpenDialog }: { candidates: Candidate[]; threshold: number; onNotify: (message: string) => void; onOpenDialog: (dialog: DialogState) => void }) {
  const [running, setRunning] = useState(false);
  const runScreening = () => {
    setRunning(true);
    onNotify(`Demo screening completed for ${rows.length} candidates. Scores are sample data; resume analysis is not connected.`);
  };
  return <>
    <PageHeading eyebrow="SMARTER SHORTLISTING" title="AI resume screening" description="Let AI surface the strongest matches from your applicant pool."><button className="secondary-button" onClick={() => onOpenDialog({ kind: "screening-settings", message: String(threshold) })}><Settings2 size={16} />Settings</button><PrimaryButton onClick={runScreening}>Run screening</PrimaryButton></PageHeading>
    <div className="screening-hero"><div className="screening-hero-copy"><div className="hero-sparkle"><Sparkles size={20} /></div><p className="eyebrow">AI-POWERED MATCHING</p><h2>Find your next great hire,<br />without the busywork.</h2><p>Our AI reviews resumes against your role requirements, scores candidate fit, and gives your team a consistent, explainable shortlist.</p><button className="white-button" onClick={runScreening}>{running ? "Run again" : "Start screening"} <ArrowRight size={16} /></button></div><div className="screening-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" /><div className="orbit-core"><Sparkles size={28} /></div><div className="orbit-chip chip-one"><Check size={14} />Skills matched</div><div className="orbit-chip chip-two"><span>94</span> Fit score</div><div className="orbit-chip chip-three"><FileSearch size={15} />Resume parsed</div></div></div>
    <div className="demo-notice">Demo mode: candidate scores and screening results are sample data. Connect your resume parser and AI service for live analysis.</div>
    <div className="screening-stats"><div><span>Awaiting review</span><strong>{rows.filter((candidate) => candidate.stage === "New").length}</strong><small>New applicants in this demo</small></div><div><span>High match</span><strong>{rows.filter((candidate) => candidate.score >= threshold).length}</strong><small>Score above {threshold}</small></div><div><span>Reviewed in workspace</span><strong>{running ? rows.length : 0}</strong><small>Demo screening runs</small></div></div>
    <div className="panel screening-queue"><div className="panel-heading"><div><h2>Recent screening results</h2><p>AI-ranked candidates ready for your review</p></div><button className="text-button" onClick={() => onNotify(`${rows.length} candidates available in the local demo list.`)}>View all <ArrowRight size={15} /></button></div><CandidateTable rows={[...rows].sort((a, b) => b.score - a.score).slice(0, 3)} onSelect={(candidate) => onOpenDialog({ kind: "candidate-actions", candidate })} /></div>
  </>;
}

function InterviewsPage({ candidates, interviews, onOpenDialog }: { candidates: Candidate[]; interviews: Interview[]; onOpenDialog: (dialog: DialogState) => void }) {
  const [view, setView] = useState("Week");
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [month, setMonth] = useState(() => new Date());
  const selected = new Date(`${selectedDate}T12:00:00`);
  const monthTitle = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const offset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const firstDay = view === "Week"
    ? new Date(selected.getFullYear(), selected.getMonth(), selected.getDate() - ((selected.getDay() + 6) % 7))
    : new Date(month.getFullYear(), month.getMonth(), 1 - offset);
  const dayCount = view === "Week" ? 7 : 42;
  const calendarDays = Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + index);
    return {
      date,
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
      inMonth: date.getMonth() === month.getMonth(),
    };
  });
  const selectedInterviews = interviews.filter((interview) => interview.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time));
  const allInterviews = [...interviews].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const moveMonth = (amount: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + amount, 1);
    setMonth(next);
    setSelectedDate(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`);
  };
  return <>
    <PageHeading eyebrow="YOUR SCHEDULE" title="Interviews" description="Coordinate conversations and keep every candidate moving."><PrimaryButton onClick={() => onOpenDialog({ kind: "interview" })}>Schedule interview</PrimaryButton></PageHeading>
    <InterviewCountCards interviews={interviews} />
    <div className="interviews-layout"><div className="panel calendar-panel"><div className="calendar-toolbar"><div><h2>{monthTitle}</h2><div className="calendar-arrows"><button aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={16} /></button><button aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={16} /></button></div></div><div className="calendar-view-switch">{["Week", "Month"].map((item) => <button key={item} className={view === item ? "selected" : ""} onClick={() => setView(item)}>{item}</button>)}</div></div><div className="calendar-grid"><div className="calendar-head"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div><div className="calendar-days">{calendarDays.map(({ date, key, inMonth }) => {
      const dayInterviews = interviews.filter((interview) => interview.date === key);
      return <button className={`calendar-day ${!inMonth ? "muted" : ""} ${key === selectedDate ? "today" : ""}`} key={key} onClick={() => { setSelectedDate(key); setMonth(new Date(date.getFullYear(), date.getMonth(), 1)); }}><span>{date.getDate()}</span>{dayInterviews.slice(0, 2).map((interview) => <div className={`calendar-event event-${(interview.status ?? "Scheduled").toLowerCase().replace("-", "")}`} key={interview.id}>{formatTime(interview.time)} {interview.candidate}</div>)}{dayInterviews.length > 2 && <small className="calendar-overflow">+{dayInterviews.length - 2} more</small>}</button>;
    })}</div></div></div>
      <div className="panel agenda-panel"><div className="panel-heading"><div><h2>{selected.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</h2><p>{selectedInterviews.length} interview records</p></div><button className="more-button" aria-label="Schedule an interview" onClick={() => onOpenDialog({ kind: "interview" })}><Plus size={18} /></button></div>{selectedInterviews.map((interview) => {
        const candidate = candidates.find((item) => item.name === interview.candidate);
        return <InterviewItem key={interview.id} time={formatTime(interview.time)} name={interview.candidate} role={interview.role} type={interview.format} status={interview.status ?? "Scheduled"} initials={candidate?.initials ?? "C"} color={candidate?.color ?? "lilac"} onClick={() => onOpenDialog({ kind: "interview-details", interview })} />;
      })}{selectedInterviews.length === 0 && <div className="empty-state">No interviews scheduled for this day.</div>}</div>
    </div>
    <div className="panel all-interviews-panel"><div className="panel-heading"><div><h2>All interview records</h2><p>Review every scheduled interview and update attendance outcomes.</p></div><span className="small-count">{interviews.length} total</span></div><div className="table-scroll"><table className="candidate-table interview-table"><thead><tr><th>Candidate</th><th>Role</th><th>Date & time</th><th>Type</th><th>Outcome</th><th /></tr></thead><tbody>{allInterviews.map((interview) => {
      const candidate = candidates.find((item) => item.name === interview.candidate);
      return <tr key={interview.id}><td><div className="candidate-cell"><Avatar initials={candidate?.initials ?? "C"} color={candidate?.color ?? "lilac"} /><div><strong>{interview.candidate}</strong><span>{candidate?.email ?? "Candidate record unavailable"}</span></div></div></td><td>{interview.role}</td><td>{formatInterviewDate(interview.date)} · {formatTime(interview.time)}</td><td>{interview.format}</td><td><StageBadge stage={interview.status ?? "Scheduled"} /></td><td><button className="row-more" aria-label={`Update ${interview.candidate} interview outcome`} onClick={() => onOpenDialog({ kind: "interview-details", interview })}><MoreHorizontal size={18} /></button></td></tr>;
    })}</tbody></table></div>{allInterviews.length === 0 && <div className="empty-state">No interview records yet. Schedule an interview to get started.</div>}</div>
  </>;
}

async function createBrowserSpeechRecognition(language: string) {
  const speechWindow = window as BrowserSpeechRecognitionWindow;
  const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (!Recognition) return null;

  let processLocally = false;
  if (Recognition.available) {
    const availability = await Recognition.available({ langs: [language], processLocally: true });
    if (availability === "available") {
      processLocally = true;
    } else if (availability === "downloadable" && Recognition.install) {
      const installed = await Recognition.install({ langs: [language] });
      if (!installed) throw new Error("The on-device speech model could not be installed. Check your connection or type the response.");
      processLocally = true;
    }
  }

  const recognition = new Recognition();
  recognition.lang = language;
  recognition.processLocally = processLocally;
  return recognition;
}

function speakInBrowser(text: string, onEnd?: () => void) {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  if (onEnd) utterance.onend = onEnd;
  window.speechSynthesis.speak(utterance);
  return true;
}

function InterviewRoom({ interview, candidate, onClose, onComplete, onAnswersChange }: { interview: Interview; candidate?: Candidate; onClose: () => void; onComplete: (answers?: string[]) => void; onAnswersChange: (answers: string[]) => void }) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [roomStarted, setRoomStarted] = useState(false);
  const [deviceError, setDeviceError] = useState("");
  const [speechError, setSpeechError] = useState("");
  const [speechConsent, setSpeechConsent] = useState(false);
  const [openAIConsent, setOpenAIConsent] = useState(false);
  const [listening, setListening] = useState(false);
  const [preparingSpeech, setPreparingSpeech] = useState(false);
  const [recordingForAI, setRecordingForAI] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [microphoneOn, setMicrophoneOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [phoneQuestionIndex, setPhoneQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const audioRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const responseHandledRef = useRef(false);
  const answersRef = useRef<string[]>([]);
  const questionIndexRef = useRef(0);
  const phoneQuestionIndexRef = useRef(0);
  const isVideo = interview.format === "Video interview";
  const isAI = interview.format === "AI screening";
  const isPhone = interview.format === "Phone interview";
  const isScheduled = (interview.status ?? "Scheduled") === "Scheduled";
  const questions = [
    "Could you briefly introduce yourself and describe your recent experience?",
    "Which skills from your background are most relevant to this role?",
    "What kind of team and work environment help you do your best work?",
  ];

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
    return () => stream?.getTracks().forEach((track) => track.stop());
  }, [stream]);

  useEffect(() => () => {
    responseHandledRef.current = true;
    recognitionRef.current?.abort();
    const recorder = audioRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.stop();
    }
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const speakPrompt = (text: string, onEnd?: () => void) => {
    setSpeechError("");
    setSpeaking(true);
    const started = speakInBrowser(text, () => {
      setSpeaking(false);
      onEnd?.();
    });
    if (!started) {
      setSpeaking(false);
      setSpeechError("Spoken prompts are not supported in this browser.");
      onEnd?.();
    }
  };

  const recordAnswer = (response: string, spoken: boolean) => {
    const cleanedResponse = response.trim();
    if (!cleanedResponse) return;
    responseHandledRef.current = true;
    recognitionRef.current?.stop();
    setListening(false);
    const updatedAnswers = [...answersRef.current, cleanedResponse];
    answersRef.current = updatedAnswers;
    setAnswers(updatedAnswers);
    setAnswer("");
    onAnswersChange(updatedAnswers);

    const currentQuestion = isPhone ? phoneQuestionIndexRef.current : questionIndexRef.current;
    if (currentQuestion < questions.length - 1) {
      const nextQuestion = currentQuestion + 1;
      if (isPhone) {
        phoneQuestionIndexRef.current = nextQuestion;
        setPhoneQuestionIndex(nextQuestion);
      } else {
        questionIndexRef.current = nextQuestion;
        setQuestionIndex(nextQuestion);
      }
      const spokenResponse = cleanedResponse.replace(/[.!?]+$/, "");
      const acknowledgment = spoken ? `Thanks for sharing. I heard: ${spokenResponse}.` : "Thanks for sharing.";
      speakPrompt(`${acknowledgment} Next question: ${questions[nextQuestion]}`, speechConsent ? startListening : undefined);
      return;
    }

    const closing = spoken
      ? "Thanks for sharing. I have recorded your responses. That completes the interview."
      : "Thanks for sharing. That completes the interview.";
    const complete = () => onComplete(updatedAnswers);
    if (!speakInBrowser(closing, complete)) complete();
  };

  const configureRecognition = (recognition: BrowserSpeechRecognition) => {
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalTranscript = "";
      let interimTranscript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalTranscript += result[0].transcript;
        else interimTranscript += result[0].transcript;
      }
      if (interimTranscript) setAnswer(interimTranscript.trim());
      if (finalTranscript.trim() && !responseHandledRef.current) {
        setAnswer(finalTranscript.trim());
        recordAnswer(finalTranscript, true);
      }
    };
    recognition.onerror = (event) => {
      responseHandledRef.current = true;
      setListening(false);
      if (event.error === "network") recognitionRef.current = null;
      const message = event.error === "not-allowed"
        ? "Microphone permission was denied. Allow microphone access or type the response."
        : event.error === "network"
          ? recognition.processLocally
            ? "On-device speech recognition could not start. Check microphone access, then try listening again or type the response."
            : "The browser speech service could not connect. An on-device model may not be available for this language. Check your internet connection, then try again or type the response."
          : `Speech recognition failed (${event.error}). Type the response or try listening again.`;
      setSpeechError(message);
    };
    recognition.onend = () => {
      setListening(false);
      if (!responseHandledRef.current) setSpeechError("No speech was captured. Select Listen for answer to try again, or type the response.");
    };
  };

  const initializeRecognition = async () => {
    if (recognitionRef.current) return recognitionRef.current;
    setPreparingSpeech(true);
    setSpeechError("");
    try {
      const recognition = await createBrowserSpeechRecognition(navigator.language || "en-US");
      if (!recognition) throw new Error("Speech recognition is unavailable in this browser.");
      configureRecognition(recognition);
      recognitionRef.current = recognition;
      return recognition;
    } finally {
      setPreparingSpeech(false);
    }
  };

  const startListening = async () => {
    if (!speechConsent) {
      setSpeechError("Give consent to browser speech-to-text before listening, or type the response.");
      return;
    }
    let recognition: BrowserSpeechRecognition;
    try {
      recognition = await initializeRecognition();
    } catch (error) {
      setSpeechError(error instanceof Error ? error.message : "Speech recognition could not be initialized. Type the response instead.");
      return;
    }
    responseHandledRef.current = false;
    setSpeechError("");
    setListening(true);
    try {
      recognition.start();
    } catch (error) {
      setListening(false);
      setSpeechError(error instanceof Error ? `Unable to start speech recognition: ${error.message}` : "Unable to start speech recognition.");
    }
  };

  const startAITranscriptionRecording = async () => {
    if (!openAIConsent) {
      setSpeechError("Confirm that the candidate consented before recording and sending audio to OpenAI.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setSpeechError("Audio recording is unavailable in this browser. Type the candidate response instead.");
      return;
    }

    responseHandledRef.current = true;
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
    setSpeechError("");

    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = audioStream;
      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
        .find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(audioStream, mimeType ? { mimeType } : undefined);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        setRecordingForAI(false);
        audioStream.getTracks().forEach((track) => track.stop());
        audioRecorderRef.current = null;
        audioStreamRef.current = null;
        setSpeechError("Audio recording failed. Check microphone access or type the response.");
      };
      recorder.onstop = () => {
        setRecordingForAI(false);
        audioStream.getTracks().forEach((track) => track.stop());
        audioRecorderRef.current = null;
        audioStreamRef.current = null;
        const audio = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        audioChunksRef.current = [];
        if (!audio.size) {
          setSpeechError("The recording was empty. Try again or type the response.");
          return;
        }

        setTranscribing(true);
        void requestAudioTranscription(audio)
          .then((transcript) => {
            setAnswer(transcript);
            setSpeechError("");
          })
          .catch((error: unknown) => {
            setSpeechError(error instanceof Error ? error.message : "The transcription service could not process this recording.");
          })
          .finally(() => setTranscribing(false));
      };
      audioRecorderRef.current = recorder;
      recorder.start();
      setRecordingForAI(true);
    } catch (error) {
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      setSpeechError(error instanceof Error ? `Unable to record audio: ${error.message}` : "Unable to record audio. Check microphone access.");
    }
  };

  const stopAITranscriptionRecording = () => {
    const recorder = audioRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setRecordingForAI(false);
      setSpeechError("The audio recording is not active. Try recording again.");
      return;
    }
    recorder.stop();
  };

  const startRoom = async () => {
    setDeviceError("");
    setSpeechError("");
    if (isAI || isPhone) {
      setRoomStarted(true);
      responseHandledRef.current = false;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      let recognition: BrowserSpeechRecognition | null = null;
      if (speechConsent) {
        try {
          recognition = await initializeRecognition();
        } catch (error) {
          setSpeechError(error instanceof Error ? error.message : "Speech recognition could not be initialized. Type the response instead.");
        }
      }

      const opening = `Hello ${candidate?.name ?? interview.candidate}, thanks for joining. Let's begin with the first question. ${questions[0]}`;
      speakPrompt(opening, speechConsent && recognition ? startListening : undefined);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setDeviceError("This browser cannot access the camera. Use a secure browser context and check device permissions.");
      return;
    }
    try {
      const localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      setStream(localStream);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "The device request failed.";
      setDeviceError(`Device access was denied or unavailable: ${reason}`);
    }
  };

  const toggleMicrophone = () => {
    const next = !microphoneOn;
    stream?.getAudioTracks().forEach((track) => { track.enabled = next; });
    setMicrophoneOn(next);
  };

  const toggleCamera = () => {
    const next = !cameraOn;
    stream?.getVideoTracks().forEach((track) => { track.enabled = next; });
    setCameraOn(next);
  };

  const status = (interview.status ?? "Scheduled");
  return (
    <section className="interview-room">
      <header className="room-header">
        <button className="secondary-button" onClick={onClose}><ChevronLeft size={16} />Back to schedule</button>
        <div><span className="room-candidate">{candidate?.name ?? interview.candidate}</span><span className="room-role">{interview.role} · {formatDateInterview(interview.date)} at {formatTime(interview.time)}</span></div>
        <StageBadge stage={status} />
      </header>
      <div className="room-banner">{isAI || isPhone ? "Speech recognition is optional and requires consent. The browser uses on-device recognition where available; otherwise its speech service may process audio. Only transcripts are saved here, not raw audio. Live calls need a configured provider." : "This video preview stays in the browser. Live video calls need a configured interview provider."}</div>
      <div className="room-content">
        <div className={`room-stage ${isVideo ? "video-stage" : ""}`}>
          {isVideo ? <video className={`local-video ${stream ? "" : "video-empty"}`} ref={videoRef} autoPlay muted playsInline /> : <div className="room-audio-visual"><div className="room-audio-icon">{isAI ? <Sparkles size={32} /> : <Headphones size={32} />}</div><h2>{isAI ? "AI screening room" : "Phone interview room"}</h2><p>{isAI ? "Work through the screening questions together." : "Use your browser microphone for this in-site audio session."}</p></div>}
          {stream && <div className="device-status"><span className="live-dot" />{isVideo ? "Camera and microphone connected" : "Microphone connected"}</div>}
          {(isAI || isPhone) && roomStarted && <div className="device-status"><span className={listening || recordingForAI ? "live-dot" : "paused-dot"} />{speaking ? "AI is speaking" : preparingSpeech ? "Preparing speech recognition" : transcribing ? "Transcribing recording" : recordingForAI ? "Recording candidate audio" : listening ? "Listening for response" : "Interview in progress"}</div>}
          {!stream && isVideo && <div className="video-placeholder"><Video size={28} /><span>Your camera preview appears here</span></div>}
          {stream && <div className="room-controls"><button className={`room-control ${!microphoneOn ? "control-off" : ""}`} onClick={toggleMicrophone} aria-label={microphoneOn ? "Mute microphone" : "Unmute microphone"}>{microphoneOn ? <Mic size={17} /> : <Mic size={17} />}{microphoneOn ? "Mute" : "Unmute"}</button>{isVideo && <button className={`room-control ${!cameraOn ? "control-off" : ""}`} onClick={toggleCamera} aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}><Video size={17} />{cameraOn ? "Camera off" : "Camera on"}</button>}</div>}
        </div>
        <aside className="room-sidebar">
          <h2>{isAI ? "Screening questions" : "Interview details"}</h2>
          <p className="room-sidebar-copy">{isAI ? "The browser voice asks each question and can transcribe spoken answers after consent. You can also type responses." : isPhone ? "The browser voice asks questions and can transcribe answers after consent. Live phone calls still need a configured provider." : "The room and device controls stay in this website. Invite the other participant through your configured interview provider."}</p>
          {(isAI || isPhone) && <label className="speech-consent"><input type="checkbox" checked={speechConsent} onChange={(event) => { setSpeechConsent(event.target.checked); if (!event.target.checked) { responseHandledRef.current = true; recognitionRef.current?.abort(); recognitionRef.current = null; setListening(false); } }} /><span>I consent to browser speech-to-text and saving the transcript in this browser. On-device recognition is preferred; otherwise the browser speech service may process audio.</span></label>}
          <div className="room-record-card"><span>Interview type</span><strong>{interview.format}</strong><span>Candidate</span><strong>{candidate?.name ?? interview.candidate}</strong>{candidate?.email && <><span>Email</span><strong>{candidate.email}</strong></>}{candidate?.phone && <><span>Phone</span><strong>{candidate.phone}</strong></>}</div>
          {isAI && <div className="question-panel"><span className="question-progress">QUESTION {Math.min(questionIndex + 1, questions.length)} OF {questions.length}</span><strong>{answers.length < questions.length ? questions[questionIndex] : "All questions answered"}</strong>{answers.map((item, index) => <p className="answer-item" key={`${index}-${item}`}><b>Q{index + 1}.</b> {item}</p>)}{roomStarted && answers.length < questions.length && <><textarea aria-label="Candidate response" rows={4} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={listening ? "Listening for the candidate's response…" : "Speak or type the candidate's response…"} /><div className="room-answer-actions">{speechConsent && <button className="secondary-button" onClick={startListening} disabled={listening || speaking || preparingSpeech}>{preparingSpeech ? "Preparing speech model…" : listening ? "Listening…" : "Listen for answer"}</button>}<button className="primary-button" onClick={() => recordAnswer(answer, false)} disabled={!answer.trim()}>{questionIndex === questions.length - 1 ? "Finish screening" : "Save answer & continue"}<ArrowRight size={15} /></button></div></>}</div>}
          {isAI && <div className="question-panel"><span className="question-progress">QUESTION {Math.min(questionIndex + 1, questions.length)} OF {questions.length}</span><strong>{answers.length < questions.length ? questions[questionIndex] : "All questions answered"}</strong>{answers.map((item, index) => <p className="answer-item" key={`${index}-${item}`}><b>Q{index + 1}.</b> {item}</p>)}{roomStarted && answers.length < questions.length && <><textarea aria-label="Candidate response" rows={4} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={listening ? "Listening for the candidate's response…" : "Speak or type the candidate's response…"} /><div className="room-answer-actions">{speechConsent && <button className="secondary-button" onClick={startListening} disabled={listening || speaking || preparingSpeech || recordingForAI || transcribing}>{preparingSpeech ? "Preparing speech model…" : listening ? "Listening…" : "Listen for answer"}</button>}<button className="primary-button" onClick={() => recordAnswer(answer, false)} disabled={!answer.trim() || recordingForAI || transcribing}>{questionIndex === questions.length - 1 ? "Finish screening" : "Save answer & continue"}<ArrowRight size={15} /></button></div></>}</div>}
          {isPhone && roomStarted && <div className="question-panel"><span className="question-progress">PHONE QUESTION {phoneQuestionIndex + 1} OF {questions.length}</span><strong>{questions[phoneQuestionIndex]}</strong>{answers.map((item, index) => <p className="answer-item" key={`${index}-${item}`}><b>Q{index + 1}.</b> {item}</p>)}<textarea aria-label="Candidate response" rows={3} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={listening ? "Listening for the candidate's response…" : "Speak or type the candidate's response…"} /><div className="room-answer-actions">{speechConsent && <button className="secondary-button" onClick={startListening} disabled={listening || speaking || preparingSpeech || recordingForAI || transcribing}>{preparingSpeech ? "Preparing speech model…" : listening ? "Listening…" : "Listen for answer"}</button>}<button className="primary-button" onClick={() => recordAnswer(answer, false)} disabled={!answer.trim() || recordingForAI || transcribing}>{phoneQuestionIndex === questions.length - 1 ? "Finish interview" : "Save response & continue"}<ArrowRight size={15} /></button></div></div>}
          {(isAI || isPhone) && roomStarted && answers.length < questions.length && <div className="question-panel ai-transcription-panel"><label className="speech-consent"><input type="checkbox" checked={openAIConsent} disabled={recordingForAI || transcribing} onChange={(event) => setOpenAIConsent(event.target.checked)} /><span>I confirm the candidate has consented to recording and sending audio to OpenAI for transcription. Audio is sent only when using this option and is not saved by this app.</span></label><div className="room-answer-actions"><button className="secondary-button" onClick={recordingForAI ? stopAITranscriptionRecording : startAITranscriptionRecording} disabled={speaking || transcribing || (!recordingForAI && !openAIConsent)}>{transcribing ? "Transcribing…" : recordingForAI ? "Stop & transcribe" : "Record for AI transcription"}</button></div></div>}
          {deviceError && <p className="device-error" role="alert">{deviceError}</p>}
          {speechError && <p className="device-error" role="alert">{speechError}</p>}
          {((isVideo && !stream) || ((isAI || isPhone) && !roomStarted)) && isScheduled && <button className="primary-button room-start-button" onClick={startRoom}><Mic size={16} />{isVideo ? "Enable camera & mic" : isPhone ? "Start phone interview" : "Start spoken screening"}</button>}
          {isVideo && stream && isScheduled && <button className="primary-button room-start-button" onClick={() => onComplete()}><Check size={16} />End interview & mark completed</button>}
          {isPhone && roomStarted && answers.length > 0 && isScheduled && <button className="secondary-button room-close-button" onClick={() => onComplete(answers)}><Check size={16} />End interview and save responses</button>}
          {!isScheduled && <p className="room-locked-note">This interview is {status.toLowerCase()}. Update its outcome from the schedule to reopen it.</p>}
          <button className="secondary-button room-close-button" onClick={onClose}>Close interview room</button>
        </aside>
      </div>
    </section>
  );
}

function formatDateInterview(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function VoicePage({ active, setActive, onNotify, onOpenDialog, greeting }: { active: boolean; setActive: (active: boolean) => void; onNotify: (message: string) => void; onOpenDialog: (dialog: DialogState) => void; greeting: string }) {
  const playGreeting = () => {
    onNotify(speakInBrowser(greeting)
      ? "Playing the configured greeting in this browser."
      : "Spoken playback is not supported in this browser.");
  };

  const toggleAgent = () => {
    if (active) {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setActive(false);
      onNotify("Demo agent paused. No live calls are connected.");
      return;
    }

    setActive(true);
    onNotify(speakInBrowser(greeting)
      ? "Demo agent activated and greeting spoken. Live candidate calls are not connected."
      : "Demo agent activated, but spoken playback is not supported in this browser.");
  };

  return <>
    <PageHeading eyebrow="AUTOMATED FIRST IMPRESSIONS" title="Voice agent" description="Your AI assistant handles initial candidate screening calls around the clock."><button className="secondary-button" onClick={() => onOpenDialog({ kind: "voice-settings", message: greeting })}><Settings2 size={16} />Configure</button></PageHeading>
    <div className="demo-notice">Demo mode: activating the agent speaks its greeting in this browser. Connect OmniDimension and your backend to handle live candidate calls.</div>
    <div className="voice-hero"><div className="voice-copy"><div className="voice-live"><span className={active ? "live-dot" : "paused-dot"} />{active ? "VOICE DEMO ACTIVE" : "AGENT IS PAUSED"}</div><h2>Meet your always-on<br />recruiting assistant.</h2><p>Our voice AI connects with applicants, gathers experience and skills, and recommends the next step — so your team can focus on the human connection.</p><div className="voice-agent-actions"><button className={active ? "pause-button" : "primary-button"} onClick={toggleAgent}>{active ? <><span className="pause-symbol">Ⅱ</span>Pause agent</> : <><Mic size={16} />Activate agent</>}</button><button className="secondary-button" onClick={playGreeting}><Volume2 size={16} />Speak greeting</button></div><span className="voice-note"><CheckCheck size={15} />{greeting}</span></div><div className="voice-visual"><div className="voice-glow" /><div className={`voice-orb ${active ? "pulse" : ""}`}><AudioLines size={47} /></div><div className="waveform">{Array.from({ length: 31 }, (_, i) => <i key={i} style={{ height: `${12 + ((i * 17 + 23) % 38)}px` }} />)}</div><span className="wave-label"><span className={active ? "live-dot" : "paused-dot"} />{active ? "Browser voice demo" : "Agent paused"}</span></div></div>
    <div className="voice-stats"><MetricCard title="Calls this month" value="342" change="+18.4%" note="vs. last month" icon={<Headphones size={18} />} tone="purple" /><MetricCard title="Avg. call duration" value="4m 32s" change="-0m 18s" note="vs. last month" icon={<Clock3 size={18} />} tone="blue" /><MetricCard title="Candidates qualified" value="86" change="+12.1%" note="vs. last month" icon={<CheckCheck size={18} />} tone="green" /><MetricCard title="Completion rate" value="94.2%" change="+2.3%" note="vs. last month" icon={<Activity size={18} />} tone="orange" /></div>
    <div className="panel activity-panel"><div className="panel-heading"><div><h2>Recent calls</h2><p>Latest conversations handled by your AI agent</p></div><button className="text-button" onClick={() => onOpenDialog({ kind: "call", message: "Recent calls" })}>View call history <ArrowRight size={15} /></button></div><div className="call-row"><Avatar initials="PB" color="peach" /><div className="call-candidate"><strong>Phoenix Baker</strong><span>Frontend Engineer</span></div><span className="call-status qualified"><i />Qualified</span><span className="call-duration">4m 18s</span><button className="play-button" onClick={() => onOpenDialog({ kind: "call", message: "Phoenix Baker" })}><Headphones size={15} />Summary</button><span className="call-date">Today, 9:18 AM</span></div><div className="call-row"><Avatar initials="LS" color="mint" /><div className="call-candidate"><strong>Lana Steiner</strong><span>Product Manager</span></div><span className="call-status review"><i />Needs review</span><span className="call-duration">6m 02s</span><button className="play-button" onClick={() => onOpenDialog({ kind: "call", message: "Lana Steiner" })}><Headphones size={15} />Summary</button><span className="call-date">Yesterday, 4:32 PM</span></div><div className="call-row"><Avatar initials="CW" color="blue" /><div className="call-candidate"><strong>Candice Wu</strong><span>Data Analyst</span></div><span className="call-status qualified"><i />Qualified</span><span className="call-duration">3m 46s</span><button className="play-button" onClick={() => onOpenDialog({ kind: "call", message: "Candice Wu" })}><Headphones size={15} />Summary</button><span className="call-date">Yesterday, 2:14 PM</span></div></div>
  </>;
}

function ReportsPage({ candidates, onExport }: { candidates: Candidate[]; onExport: () => void }) {
  const [period, setPeriod] = useState("Last 30 days");
  const inScreening = candidates.filter((candidate) => ["Screening", "Interview", "Offer", "Hired"].includes(candidate.stage)).length;
  const inInterview = candidates.filter((candidate) => ["Interview", "Offer", "Hired"].includes(candidate.stage)).length;
  const hired = candidates.filter((candidate) => candidate.stage === "Hired").length;
  const funnelStages = [
    { label: "Applied", count: candidates.length, percent: "100%", style: "funnel-one" },
    { label: "AI screening", count: inScreening, percent: candidates.length ? `${Math.round(inScreening / candidates.length * 100)}%` : "0%", style: "funnel-two" },
    { label: "Interview", count: inInterview, percent: candidates.length ? `${Math.round(inInterview / candidates.length * 100)}%` : "0%", style: "funnel-three" },
    { label: "Offer", count: candidates.filter((candidate) => candidate.stage === "Offer").length, percent: "—", style: "funnel-four" },
    { label: "Hired", count: hired, percent: candidates.length ? `${Math.round(hired / candidates.length * 100)}%` : "0%", style: "funnel-five" },
  ];
  return <>
    <PageHeading eyebrow="HIRING ANALYTICS" title="Reports" description="Measure hiring performance and understand what's working."><button className="secondary-button" onClick={onExport}><ArrowDown size={16} />Export report</button><select className="period-button" aria-label="Report period" value={period} onChange={(event) => setPeriod(event.target.value)}><option>Last 7 days</option><option>Last 30 days</option><option>Last 90 days</option></select></PageHeading>
    <div className="metrics-grid"><MetricCard title="Time to hire" value="18 days" change="-2.4 days" note="vs. last month" icon={<Clock3 size={18} />} tone="purple" /><MetricCard title="Offer acceptance" value="86%" change="+4.2%" note="vs. last month" icon={<CheckCheck size={18} />} tone="green" /><MetricCard title="Candidates per hire" value="14.2" change="-1.8" note="vs. last month" icon={<UsersRound size={18} />} tone="blue" /><MetricCard title="Interview to offer" value="32%" change="+3.1%" note="vs. last month" icon={<Video size={18} />} tone="orange" /></div>
    <div className="panel report-panel"><div className="panel-heading"><div><h2>Hiring funnel</h2><p>Candidate conversion across every stage · {period.toLowerCase()} sample</p></div></div><div className="funnel">{funnelStages.map(({ label, count, percent, style }) => <div className="funnel-row" key={label}><span>{label}</span><div className="funnel-track"><i className={style} style={{ width: `${candidates.length ? Math.max(0, count / candidates.length * 100) : 0}%` }} /></div><strong>{count}</strong><small>{percent}</small></div>)}</div></div>
    <div className="panel report-insight"><div className="insight-icon"><Sparkles size={19} /></div><div><strong>AI insight</strong><p>Roles using AI voice screening are moving candidates to first interview <b>2.4 days faster</b> than roles without it.</p></div><ArrowDownRight className="insight-arrow" size={20} /></div>
  </>;
}

export default App;
