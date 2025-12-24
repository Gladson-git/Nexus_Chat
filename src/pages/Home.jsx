// src/pages/Home.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { db } from "../firebase.js";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
} from "firebase/firestore";

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [groupName, setGroupName] = useState("");

  const [allUsers, setAllUsers] = useState([]);
  const [directChats, setDirectChats] = useState([]);

  // Groups where current user is a member
  useEffect(() => {
    const q = query(
      collection(db, "groups"),
      where("members", "array-contains", user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setGroups(list);
    });

    return () => unsub();
  }, [user.uid]);

  // Load all users (for starting direct chats)
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "users"), (snap) => {
      const list = snap.docs.map((d) => d.data());
      setAllUsers(list);
    });
    return () => unsub();
  }, []);

  // Direct chats where current user is a member
  useEffect(() => {
    const q = query(
      collection(db, "directChats"),
      where("members", "array-contains", user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setDirectChats(list);
    });

    return () => unsub();
  }, [user.uid]);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;

    await addDoc(collection(db, "groups"), {
      name: groupName.trim(),
      createdBy: user.uid,
      members: [user.uid],
      createdAt: serverTimestamp(),
    });

    setGroupName("");
  };

  // Start or open a one-to-one chat
  const startDirectChat = async (otherUser) => {
    const myId = user.uid;
    const otherId = otherUser.uid;

    // Create a stable ID based on both user IDs
    const chatId = [myId, otherId].sort().join("_");
    const chatRef = doc(db, "directChats", chatId);

    const snap = await getDoc(chatRef);
    if (!snap.exists()) {
      await setDoc(chatRef, {
        members: [myId, otherId],
        memberNames: {
          [myId]: user.displayName || user.email,
          [otherId]: otherUser.name || otherUser.email,
        },
        createdAt: serverTimestamp(),
      });
    }

    navigate(`/chat/${chatId}`);
  };

  // Convenience: map userId -> user object
  const usersById = useMemo(() => {
    const map = {};
    allUsers.forEach((u) => {
      map[u.uid] = u;
    });
    return map;
  }, [allUsers]);

  // Users to show in "start chat" list (exclude myself)
  const otherUsers = allUsers.filter((u) => u.uid !== user.uid);

  return (
    <div className="card" style={{ maxWidth: "900px" }}>
      <h2>Welcome to Nexus Chat</h2>
      <p className="subtitle">
        Logged in as <strong>{user?.email}</strong>
      </p>

      {/* DIRECT CHATS SECTION */}
      <h3 style={{ marginTop: "18px" }}>Your Chats</h3>
      {directChats.length === 0 ? (
        <p style={{ fontSize: "0.9rem", color: "#6b7280" }}>
          You have no direct chats yet. Start one below.
        </p>
      ) : (
        <ul style={{ listStyle: "none", paddingLeft: 0, marginTop: "8px" }}>
          {directChats.map((chat) => {
            const otherId = chat.members.find((id) => id !== user.uid);
            const otherUser = usersById[otherId];
            const displayName =
              (chat.memberNames && chat.memberNames[otherId]) ||
              otherUser?.name ||
              otherUser?.email ||
              "Chat";

            return (
              <li
                key={chat.id}
                style={{
                  padding: "8px 10px",
                  borderRadius: "10px",
                  border: "1px solid #e5e7eb",
                  marginBottom: "6px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.95rem",
                }}
              >
                <span>{displayName}</span>
                <Link
                  to={`/chat/${chat.id}`}
                  style={{
                    fontSize: "0.85rem",
                    textDecoration: "none",
                    color: "#0ea5e9",
                    fontWeight: 600,
                  }}
                >
                  Open
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {/* START NEW DIRECT CHAT */}
      <h4 style={{ marginTop: "18px" }}>Start a new chat</h4>
      {otherUsers.length === 0 ? (
        <p style={{ fontSize: "0.85rem", color: "#6b7280" }}>
          No other users yet. Create another account to test.
        </p>
      ) : (
        <ul style={{ listStyle: "none", paddingLeft: 0, marginTop: "6px" }}>
          {otherUsers.map((u) => (
            <li
              key={u.uid}
              style={{
                marginBottom: "4px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "0.9rem",
              }}
            >
              <span>{u.name || u.email}</span>
              <button
                type="button"
                onClick={() => startDirectChat(u)}
                style={{
                  border: "none",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  background: "#e5e7eb",
                  cursor: "pointer",
                  fontSize: "0.8rem",
                }}
              >
                Message
              </button>
            </li>
          ))}
        </ul>
      )}

      <hr style={{ margin: "18px 0" }} />

      {/* GROUPS SECTION */}
      <h3>Your Groups</h3>
      {groups.length === 0 ? (
        <p style={{ fontSize: "0.9rem", color: "#6b7280" }}>
          You are not in any groups yet. Create one below.
        </p>
      ) : (
        <ul style={{ listStyle: "none", paddingLeft: 0, marginTop: "8px" }}>
          {groups.map((g) => (
            <li
              key={g.id}
              style={{
                padding: "8px 10px",
                borderRadius: "10px",
                border: "1px solid #e5e7eb",
                marginBottom: "6px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "0.95rem",
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{g.name}</div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "#6b7280",
                    marginTop: "2px",
                  }}
                >
                  Members: {g.members?.length ?? 1}
                </div>
              </div>
              <Link
                to={`/group/${g.id}`}
                style={{
                  fontSize: "0.85rem",
                  textDecoration: "none",
                  color: "#0ea5e9",
                  fontWeight: 600,
                }}
              >
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* CREATE GROUP */}
      <h4 style={{ marginTop: "18px" }}>Create new group</h4>
      <form onSubmit={handleCreateGroup}>
        <div className="form-group">
          <label>Group name</label>
          <input
            placeholder="e.g. College Friends, Project Team"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn-primary">
          Create group
        </button>
      </form>
    </div>
  );
}
