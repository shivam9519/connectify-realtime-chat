const ChatWindow = ({ selectedUser, messages, currentUser, loading }) => {
  if (!selectedUser) {
    return (
      <div className="empty-chat">
        <h2>Welcome to Connectify</h2>
        <p>Select a person to start chatting.</p>
      </div>
    );
  }

  // Get logged-in user's ID
  const currentUserId = String(
    currentUser?._id || currentUser?.id || ""
  );

  return (
    <div className="chat-window">
      {/* Chat Header */}
      <div className="chat-header">
        <div className="user-avatar">
          {selectedUser.username?.charAt(0).toUpperCase()}
        </div>

        <div>
          <h3>{selectedUser.username}</h3>
          <small>Connectify conversation</small>
        </div>
      </div>

      {/* Messages */}
      <div className="messages-container">
        {loading ? (
          <p className="empty-text">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="empty-text">No messages yet. Say hello!</p>
        ) : (
          messages.map((message) => {
            // Handle both populated sender objects and sender IDs
            const senderId = String(
              message.sender?._id ||
              message.sender?.id ||
              message.sender ||
              ""
            );

            const isOwnMessage = senderId === currentUserId;

            return (
              <div
                key={message._id}
                className={`message ${
                  isOwnMessage ? "sent" : "received"
                }`}
              >
                <p>{message.content}</p>

                <small>
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ChatWindow;