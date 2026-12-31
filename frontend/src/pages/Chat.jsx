import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import MessageInput from "../components/MessageInput";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

const Chat = () => {
  const { user, logout } = useAuth();

  const [users, setUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);

  const [selectedUser, setSelectedUser] = useState(null);
  const [conversationId, setConversationId] = useState(null);

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const activeConversationRef = useRef(null);
  const requestIdRef = useRef(0);

  // Initialize users and socket connection
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const response = await api.get("/users");
        setUsers(response.data.users || []);
      } catch (error) {
        console.error("Load users error:", error);
        setError("Unable to load users.");
      }
    };

    loadUsers();

    const token = localStorage.getItem("token");

    const socket = io(SOCKET_URL, {
      auth: { token },
    });

    socketRef.current = socket;

    socket.on("online_users", (userIds) => {
      setOnlineUsers(userIds);
    });

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
      setError("Real-time connection failed. Please refresh.");
    });

    socket.on("receive_message", (message) => {
      if (
        String(message.conversationId) !==
        String(activeConversationRef.current)
      ) {
        return;
      }

      setMessages((previous) => {
        const exists = previous.some(
          (item) => String(item._id) === String(message._id)
        );

        if (exists) return previous;

        return [...previous, message];
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);


  // Open conversation
  const openConversation = async (otherUser) => {
    const requestId = ++requestIdRef.current;

    setSelectedUser(otherUser);
    setConversationId(null);
    setMessages([]);
    setError("");
    setLoadingMessages(true);

    activeConversationRef.current = null;

    try {
      const response = await api.post("/conversations", {
        receiverId: otherUser._id,
      });

      if (requestId !== requestIdRef.current) return;

      const conversation = response.data.conversation || response.data;
      const newConversationId = conversation._id;

      if (!newConversationId) {
        throw new Error("Conversation ID not found.");
      }

      const socket = socketRef.current;

      if (!socket?.connected) {
        throw new Error("Socket connection is not ready.");
      }

      const joinResult = await new Promise((resolve) => {
        socket.emit("join_conversation", newConversationId, resolve);
      });

      if (requestId !== requestIdRef.current) return;

      if (!joinResult?.success) {
        throw new Error(joinResult?.message || "Unable to join conversation.");
      }

      setConversationId(newConversationId);
      activeConversationRef.current = newConversationId;

      const messageResponse = await api.get(
        `/messages/${newConversationId}`
      );

      if (requestId !== requestIdRef.current) return;

      const history = messageResponse.data.messages || [];

      setMessages((previous) => {
        const combined = [...history, ...previous];

        const unique = Array.from(
          new Map(
            combined.map((message) => [String(message._id), message])
          ).values()
        );

        return unique.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
        );
      });

    } catch (error) {
      if (requestId !== requestIdRef.current) return;

      console.error("Conversation error:", error);

      setError(
        error.response?.data?.message ||
        error.message ||
        "Unable to open conversation."
      );

      activeConversationRef.current = null;
      setConversationId(null);

    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingMessages(false);
      }
    }
  };


  // Send message
  const sendMessage = (content) => {
    if (!conversationId || !socketRef.current?.connected || sending) {
      setError("Chat connection is not ready.");
      return;
    }

    setSending(true);
    setError("");

    socketRef.current.emit(
      "send_message",
      {
        conversationId,
        content,
      },
      (response) => {
        setSending(false);

        if (!response?.success) {
          setError(response?.message || "Message could not be sent.");
        }
      }
    );
  };


  return (
    <div className="chat-layout">
      <Sidebar
        users={users}
        selectedUser={selectedUser}
        onSelectUser={openConversation}
        currentUser={user}
        onLogout={logout}
        onlineUsers={onlineUsers}
      />

      <main className="chat-main">
        {error && <div className="chat-error">{error}</div>}

        <ChatWindow
          selectedUser={selectedUser}
          messages={messages}
          currentUser={user}
          loading={loadingMessages}
        />

        {selectedUser && (
          <MessageInput
            onSend={sendMessage}
            disabled={!conversationId || sending}
          />
        )}
      </main>
    </div>
  );
};

export default Chat;