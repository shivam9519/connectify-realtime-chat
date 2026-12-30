import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import MessageInput from "../components/MessageInput";

const SOCKET_URL = "http://localhost:5000";

const Chat = () => {
  const { user, logout } = useAuth();

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [conversationId, setConversationId] = useState(null);

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const activeConversationRef = useRef(null);

  // Load registered users and connect Socket.IO
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const response = await api.get("/users");
        setUsers(response.data.users || []);
      } catch (error) {
        setError("Unable to load users.");
        console.error(error);
      }
    };

    loadUsers();

    const token = localStorage.getItem("token");

    const socket = io(SOCKET_URL, {
      auth: { token },
    });

    socketRef.current = socket;

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
      setError("Real-time connection failed. Please refresh.");
    });

    socket.on("receive_message", (message) => {
      if (
        String(message.conversationId) ===
        String(activeConversationRef.current)
      ) {
        setMessages((previous) => {
          if (previous.some((item) => item._id === message._id)) {
            return previous;
          }

          return [...previous, message];
        });
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  // Open a conversation with selected user
  const openConversation = async (otherUser) => {
    setSelectedUser(otherUser);
    setConversationId(null);
    activeConversationRef.current = null;
    setMessages([]);
    setError("");
    setLoadingMessages(true);

    try {
      const response = await api.post("/conversations", {
        receiverId: otherUser._id,
      });

      const conversation =
        response.data.conversation || response.data;

      const newConversationId = conversation._id;

      setConversationId(newConversationId);
      activeConversationRef.current = newConversationId;

      // Join the conversation's Socket.IO room
      socketRef.current.emit(
        "join_conversation",
        newConversationId,
        (result) => {
          if (!result?.success) {
            setError("Unable to join this conversation.");
          }
        }
      );

      // Fetch previous messages
      const messageResponse = await api.get(
        `/messages/${newConversationId}`
      );

      setMessages(messageResponse.data.messages || []);
    } catch (error) {
      console.error("Conversation error:", error);
      setError(
        error.response?.data?.message ||
        "Unable to open conversation."
      );
    } finally {
      setLoadingMessages(false);
    }
  };

  // Send message using Socket.IO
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