import { db } from "../firebase";
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  increment,
  arrayUnion,
  arrayRemove,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  getDocs,
} from "firebase/firestore";
import { computeSlaStatus, routeIssue } from "./router";

export interface Issue {
  id: string;
  issue_type: string;
  severity: "Critical" | "Medium" | "Low";
  department: string;
  description: string;
  complaint_letter: string;
  location: { lat: number | null; lng: number | null };
  status: "Reported" | "Verified" | "In Progress" | "Resolved";
  status_history: Array<{ status: string; timestamp: string | any }>;
  upvotes: number;
  upvoted_by: string[];
  userId: string;
  userName: string;
  userEmail: string;
  userPhoto: string;
  timestamp: any;
  confidence: number;
  embedding: number[];
  duplicate_of: string | null;
  merged_count: number;
  sla_due_at: any;
  sla_breached: boolean;
  resolution_proof_url: string | null;
  resolution_verified: boolean;
  model_eval?: {
    models_tried: string[];
    agreement_score: number;
    winning_model: string;
  };
}

const LOCAL_STORAGE_KEY = "fmc_issues_db";

export const DEFAULT_DEMO_ISSUES: Issue[] = [
  {
    id: "demo-pothole",
    issue_type: "Major Pothole",
    severity: "Critical",
    department: "Roads & Infrastructure",
    description:
      "Deep tire-popping hole right in the middle of the main lane near 5th Avenue, causing active tire damage and traffic swerving.",
    complaint_letter:
      "Dear Roads & Infrastructure Team,\n\nI am writing to formally report a dangerous road condition: a Major Pothole... Please resolve this immediately as it poses an active safety threat.\n\nSincerely,\nConcerned Citizen",
    location: { lat: 40.7148, lng: -74.004 },
    status: "Verified",
    status_history: [
      {
        status: "Reported",
        timestamp: new Date(Date.now() - 36 * 3600000).toISOString(),
      },
      {
        status: "Verified",
        timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
      },
    ],
    upvotes: 8,
    upvoted_by: ["user-2", "user-3"],
    userId: "demo-citizen",
    userName: "Alex Rivers",
    userEmail: "alex@fixmycity.gov",
    userPhoto:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    timestamp: new Date(Date.now() - 36 * 3600000).toISOString(),
    confidence: 96,
    embedding: Array.from({ length: 128 }, () => Math.random() - 0.5),
    duplicate_of: null,
    merged_count: 0,
    sla_due_at: new Date(Date.now() + 12 * 3600000).toISOString(), // due in 12 hours
    sla_breached: false,
    resolution_proof_url: null,
    resolution_verified: false,
  },
  {
    id: "demo-leak",
    issue_type: "Water Main Leak",
    severity: "Medium",
    department: "Water & Sewage",
    description:
      "Water gushing from a cracked pipe under the pavement, flooding the sidewalk and wasting clean drinking water for the last 2 days.",
    complaint_letter:
      "Dear Water & Sewage Team,\n\nThis letter is to report an ongoing water leak... Please schedule an immediate inspection.\n\nSincerely,\nLocal Neighbor",
    location: { lat: 40.7218, lng: -74.011 },
    status: "In Progress",
    status_history: [
      {
        status: "Reported",
        timestamp: new Date(Date.now() - 48 * 3600000).toISOString(),
      },
      {
        status: "Verified",
        timestamp: new Date(Date.now() - 40 * 3600000).toISOString(),
      },
      {
        status: "In Progress",
        timestamp: new Date(Date.now() - 12 * 3600000).toISOString(),
      },
    ],
    upvotes: 5,
    upvoted_by: ["user-1"],
    userId: "demo-citizen-2",
    userName: "Jordan Lee",
    userEmail: "jordan@fixmycity.gov",
    userPhoto:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200",
    timestamp: new Date(Date.now() - 48 * 3600000).toISOString(),
    confidence: 90,
    embedding: Array.from({ length: 128 }, () => Math.random() - 0.5),
    duplicate_of: null,
    merged_count: 0,
    sla_due_at: new Date(Date.now() + 48 * 3600000).toISOString(), // due in 48 hours
    sla_breached: false,
    resolution_proof_url: null,
    resolution_verified: false,
  },
  {
    id: "demo-light",
    issue_type: "Broken Streetlight",
    severity: "Low",
    department: "Electrical & Street Lighting",
    description:
      "The street light in front of house 14 is dead. The street is extremely dark at night, causing a safety concern for walking residents.",
    complaint_letter:
      "Dear Electrical & Street Lighting Team,\n\nI am reporting a broken street light on our residential block... Please change the bulb.\n\nSincerely,\nConcerned Neighbor",
    location: { lat: 40.7088, lng: -74.009 },
    status: "Reported",
    status_history: [
      {
        status: "Reported",
        timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
      },
    ],
    upvotes: 2,
    upvoted_by: [],
    userId: "demo-citizen-3",
    userName: "Zoe Chen",
    userEmail: "zoe@fixmycity.gov",
    userPhoto:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200",
    timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
    confidence: 84,
    embedding: Array.from({ length: 128 }, () => Math.random() - 0.5),
    duplicate_of: null,
    merged_count: 0,
    sla_due_at: new Date(Date.now() + 334 * 3600000).toISOString(), // due in 14 days
    sla_breached: false,
    resolution_proof_url: null,
    resolution_verified: false,
  },
  {
    id: "demo-waste",
    issue_type: "Garbage Dump Overflow",
    severity: "Medium",
    department: "Sanitation & Waste",
    description:
      "A huge pile of uncollected garbage bags and rotten waste blocks the sidewalk, attracting stray dogs, crows, and emitting foul smells.",
    complaint_letter:
      "Dear Sanitation & Waste Team,\n\nThis formal letter is to report a municipal garbage dump overflow... Please send a sanitation truck immediately.\n\nSincerely,\nConcerned Citizen",
    location: { lat: 40.7158, lng: -74.022 },
    status: "Resolved",
    status_history: [
      {
        status: "Reported",
        timestamp: new Date(Date.now() - 120 * 3600000).toISOString(),
      },
      {
        status: "Verified",
        timestamp: new Date(Date.now() - 110 * 3600000).toISOString(),
      },
      {
        status: "In Progress",
        timestamp: new Date(Date.now() - 80 * 3600000).toISOString(),
      },
      {
        status: "Resolved",
        timestamp: new Date(Date.now() - 10 * 3600000).toISOString(),
      },
    ],
    upvotes: 11,
    upvoted_by: ["user-1", "user-2", "user-3", "user-4", "user-5"],
    userId: "demo-citizen-4",
    userName: "Marcus Vane",
    userEmail: "marcus@fixmycity.gov",
    userPhoto:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200",
    timestamp: new Date(Date.now() - 120 * 3600000).toISOString(),
    confidence: 88,
    embedding: Array.from({ length: 128 }, () => Math.random() - 0.5),
    duplicate_of: null,
    merged_count: 0,
    sla_due_at: new Date(Date.now() - 24 * 3600000).toISOString(), // expired yesterday
    sla_breached: false,
    resolution_proof_url:
      "https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&q=80&w=600",
    resolution_verified: true,
  },
];

// Read issues from LocalStorage
function getLocalIssues(): Issue[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(DEFAULT_DEMO_ISSUES),
      );
      return DEFAULT_DEMO_ISSUES;
    }
    const parsed = JSON.parse(raw);
    return parsed.map((item: any) => ({
      ...item,
      timestamp: item.timestamp ? new Date(item.timestamp) : new Date(),
      sla_due_at: item.sla_due_at ? new Date(item.sla_due_at) : new Date(),
    }));
  } catch (error) {
    console.error("Local DB read failed:", error);
    return DEFAULT_DEMO_ISSUES;
  }
}

// Write issues to LocalStorage
function saveLocalIssues(issues: Issue[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(issues));
  } catch (error) {
    console.error("Local DB write failed:", error);
  }
}

// 1. Subscribe to Issues (realtime)
export function subscribeToIssues(
  onIssuesChange: (issues: Issue[]) => void,
  onError?: (err: any) => void,
) {
  // If Firestore is set up and active, use it
  if (db) {
    try {
      const q = query(collection(db, "issues"), orderBy("timestamp", "desc"));
      return onSnapshot(
        q,
        (snapshot) => {
          const list: Issue[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            list.push({
              id: docSnap.id,
              ...data,
              timestamp: data.timestamp?.toDate() || new Date(),
              sla_due_at: data.sla_due_at?.toDate() || new Date(),
              status_history:
                data.status_history?.map((h: any) => ({
                  ...h,
                  timestamp: h.timestamp?.toDate
                    ? h.timestamp.toDate()
                    : h.timestamp,
                })) || [],
            } as Issue);
          });

          if (list.length === 0) {
            // Firestore is ready but empty, seed or fall back to demo issues
            onIssuesChange(DEFAULT_DEMO_ISSUES);
          } else {
            onIssuesChange(list);
          }
        },
        (err) => {
          console.error(
            "Firestore onSnapshot error, falling back to local storage:",
            err,
          );
          if (onError) onError(err);
          // Fallback to local subscription trigger
          onIssuesChange(getLocalIssues());
        },
      );
    } catch (err) {
      console.warn(
        "Firestore subscription failed, falling back to local storage",
        err,
      );
    }
  }

  // Local state listener proxy using standard polling/setInterval
  const localIssues = getLocalIssues();
  onIssuesChange(localIssues);

  const handle = setInterval(() => {
    onIssuesChange(getLocalIssues());
  }, 2000);

  return () => clearInterval(handle);
}

// 2. Create a new civic issue report
export async function createIssue(
  input: Omit<
    Issue,
    | "id"
    | "timestamp"
    | "sla_due_at"
    | "sla_breached"
    | "status"
    | "status_history"
    | "upvotes"
    | "upvoted_by"
    | "duplicate_of"
    | "merged_count"
    | "resolution_proof_url"
    | "resolution_verified"
  >,
) {
  const { severity, department } = input;
  const route = routeIssue({ severity, department });

  const payload: Omit<Issue, "id"> = {
    ...input,
    status: "Reported",
    status_history: [
      { status: "Reported", timestamp: new Date().toISOString() },
    ],
    upvotes: 0,
    upvoted_by: [],
    duplicate_of: null,
    merged_count: 0,
    sla_due_at: route.sla_due_at,
    sla_breached: false,
    resolution_proof_url: null,
    resolution_verified: false,
    timestamp: new Date(),
  };

  if (db) {
    try {
      const colRef = collection(db, "issues");
      const docRef = await addDoc(colRef, {
        ...payload,
        timestamp: serverTimestamp(),
        sla_due_at: route.sla_due_at,
      });
      return docRef.id;
    } catch (error) {
      console.warn(
        "[Firestore Create Failed] Falling back to Local Storage:",
        error,
      );
    }
  }

  // Local storage write
  const list = getLocalIssues();
  const id = `local-issue-${Date.now()}`;
  const localNewItem: Issue = {
    id,
    ...payload,
    timestamp: new Date(),
  };
  list.unshift(localNewItem);
  saveLocalIssues(list);
  return id;
}

// 3. Upvote an issue
export async function upvoteIssue(issueId: string, userId: string) {
  if (db && !issueId.startsWith("local-")) {
    try {
      const docRef = doc(db, "issues", issueId);
      await updateDoc(docRef, {
        upvotes: increment(1),
        upvoted_by: arrayUnion(userId),
      });
      return;
    } catch (err) {
      console.warn("Firestore upvote failed, falling back to local:", err);
    }
  }

  // Local storage vote
  const list = getLocalIssues();
  const index = list.findIndex((i) => i.id === issueId);
  if (index !== -1) {
    const issue = list[index];
    if (!issue.upvoted_by.includes(userId)) {
      issue.upvotes += 1;
      issue.upvoted_by.push(userId);
      list[index] = issue;
      saveLocalIssues(list);
    }
  }
}

// 4. Remove upvote
export async function removeUpvote(issueId: string, userId: string) {
  if (db && !issueId.startsWith("local-")) {
    try {
      const docRef = doc(db, "issues", issueId);
      await updateDoc(docRef, {
        upvotes: increment(-1),
        upvoted_by: arrayRemove(userId),
      });
      return;
    } catch (err) {
      console.warn(
        "Firestore remove upvote failed, falling back to local:",
        err,
      );
    }
  }

  // Local storage vote removal
  const list = getLocalIssues();
  const index = list.findIndex((i) => i.id === issueId);
  if (index !== -1) {
    const issue = list[index];
    const uidx = issue.upvoted_by.indexOf(userId);
    if (uidx !== -1) {
      issue.upvotes = Math.max(0, issue.upvotes - 1);
      issue.upvoted_by.splice(uidx, 1);
      list[index] = issue;
      saveLocalIssues(list);
    }
  }
}

// 5. Update issue status
export async function updateIssueStatus(
  issueId: string,
  status: Issue["status"],
) {
  const statusUpdate = {
    status,
    timestamp: new Date().toISOString(),
  };

  if (db && !issueId.startsWith("local-")) {
    try {
      const docRef = doc(db, "issues", issueId);
      await updateDoc(docRef, {
        status,
        status_history: arrayUnion(statusUpdate),
      });
      return;
    } catch (err) {
      console.warn(
        "Firestore update status failed, falling back to local:",
        err,
      );
    }
  }

  // Local storage status update
  const list = getLocalIssues();
  const index = list.findIndex((i) => i.id === issueId);
  if (index !== -1) {
    const issue = list[index];
    issue.status = status;
    issue.status_history.push(statusUpdate);
    list[index] = issue;
    saveLocalIssues(list);
  }
}

// 6. Merge duplicate issue into an existing one
export async function mergeIntoExisting(
  existingIssueId: string,
  reporterUserId: string,
) {
  if (db && !existingIssueId.startsWith("local-")) {
    try {
      const docRef = doc(db, "issues", existingIssueId);
      await updateDoc(docRef, {
        merged_count: increment(1),
        upvotes: increment(1),
        upvoted_by: arrayUnion(reporterUserId),
      });
      return;
    } catch (err) {
      console.warn(
        "Firestore merge duplicate failed, falling back to local:",
        err,
      );
    }
  }

  // Local Storage merge
  const list = getLocalIssues();
  const index = list.findIndex((i) => i.id === existingIssueId);
  if (index !== -1) {
    const issue = list[index];
    issue.merged_count = (issue.merged_count || 0) + 1;
    issue.upvotes += 1;
    if (!issue.upvoted_by.includes(reporterUserId)) {
      issue.upvoted_by.push(reporterUserId);
    }
    list[index] = issue;
    saveLocalIssues(list);
  }
}

// 7. Attach proof of resolution
export async function attachResolutionProof(
  issueId: string,
  photoUrl: string,
  verificationResult: { resolved: boolean; notes: string },
) {
  const isVerified = verificationResult.resolved;
  const statusUpdate = {
    status: isVerified ? ("Resolved" as const) : ("In Progress" as const),
    timestamp: new Date().toISOString(),
  };

  if (db && !issueId.startsWith("local-")) {
    try {
      const docRef = doc(db, "issues", issueId);
      const updates: any = {
        resolution_proof_url: photoUrl,
        resolution_verified: isVerified,
      };

      if (isVerified) {
        updates.status = "Resolved";
        updates.status_history = arrayUnion({
          status: "Resolved",
          timestamp: new Date().toISOString(),
          notes: verificationResult.notes,
        });
      }

      await updateDoc(docRef, updates);
      return;
    } catch (err) {
      console.warn(
        "Firestore resolution proof failed, falling back to local:",
        err,
      );
    }
  }

  // Local storage resolution proof update
  const list = getLocalIssues();
  const index = list.findIndex((i) => i.id === issueId);
  if (index !== -1) {
    const issue = list[index];
    issue.resolution_proof_url = photoUrl;
    issue.resolution_verified = isVerified;
    if (isVerified) {
      issue.status = "Resolved";
      issue.status_history.push({
        status: "Resolved",
        timestamp: new Date().toISOString(),
      });
    }
    list[index] = issue;
    saveLocalIssues(list);
  }
}

// ────────────────────────────────────────
// COMPUTATIONS & ANALYTICS
// ────────────────────────────────────────

export interface LeaderboardUser {
  userId: string;
  userName: string;
  userPhoto: string;
  userEmail: string;
  issueCount: number;
  totalUpvotes: number;
  resolvedCount: number;
}

// Build Leaderboard: Group by userId, calculate statistics, return top 10
export function buildLeaderboard(issues: Issue[]): LeaderboardUser[] {
  const usersMap: Record<string, LeaderboardUser> = {};

  issues.forEach((issue) => {
    const uid = issue.userId || "anonymous";
    if (!usersMap[uid]) {
      usersMap[uid] = {
        userId: uid,
        userName: issue.userName || "Anonymous Citizen",
        userPhoto: issue.userPhoto || "",
        userEmail: issue.userEmail || "anonymous@fixmycity.gov",
        issueCount: 0,
        totalUpvotes: 0,
        resolvedCount: 0,
      };
    }

    usersMap[uid].issueCount += 1;
    usersMap[uid].totalUpvotes += issue.upvotes || 0;
    if (issue.status === "Resolved") {
      usersMap[uid].resolvedCount += 1;
    }
  });

  const sortedList = Object.values(usersMap).sort((a, b) => {
    // Primary: Reports filed, Secondary: Upvotes accumulated, Tertiary: Resolved reports
    return (
      b.issueCount - a.issueCount ||
      b.totalUpvotes - a.totalUpvotes ||
      b.resolvedCount - a.resolvedCount
    );
  });

  return sortedList.slice(0, 10);
}

// Build Admin Department Queue: Sorted by (breached desc, severity priority asc, due_at asc)
export function buildAdminQueue(issues: Issue[]): Issue[] {
  // Filter out Resolved issues from administrative queues
  const openIssues = issues.filter((i) => i.status !== "Resolved");

  return openIssues
    .map((issue) => {
      const { breached } = computeSlaStatus(issue);
      return {
        ...issue,
        sla_breached: breached,
      };
    })
    .sort((a, b) => {
      // 1. SLA Breached (overdue) takes absolute top priority
      if (a.sla_breached && !b.sla_breached) return -1;
      if (!a.sla_breached && b.sla_breached) return 1;

      // 2. Severity Priority (Critical = 1, Medium = 2, Low = 3)
      const priorityA =
        a.severity === "Critical" ? 1 : a.severity === "Medium" ? 2 : 3;
      const priorityB =
        b.severity === "Critical" ? 1 : b.severity === "Medium" ? 2 : 3;
      if (priorityA !== priorityB) return priorityA - priorityB;

      // 3. Earliest due date
      const dueA = new Date(a.sla_due_at).getTime();
      const dueB = new Date(b.sla_due_at).getTime();
      return dueA - dueB;
    });
}
