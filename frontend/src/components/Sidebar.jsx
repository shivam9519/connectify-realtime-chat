import { useState } from "react";

const Sidebar = ({
  users,
  selectedUser,
  onSelectUser,
  currentUser,
  onLogout,
  onlineUsers = [],
}) => {
  const [search, setSearch] = useState("");

  const filteredUsers = users.filter((user) => {
    const username = user.username?.toLowerCase() || "";
    const email = user.email?.toLowerCase() || "";
    const query = search.toLowerCase();

    return username.includes(query) || email.includes(query);
  });

  const isOnline = (userId) => {
    return onlineUsers.some(
      (id) => String(id) === String(userId)
    );
  };

  return (
    <aside className="sidebar">

      <div className="sidebar-header">
        <h2>Connectify</h2>

        <button onClick={onLogout} className="logout-btn">
          Logout
        </button>
      </div>

      <div className="current-user">
        Logged in as <strong>{currentUser?.username}</strong>

        <span className="current-user-status">
          <span className="status-dot online"></span>
          You are online
        </span>
      </div>

      <input
        className="search-input"
        placeholder="Search by name or email..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <h3>People</h3>

      <div className="users-list">

        {filteredUsers.map((user) => {
          const online = isOnline(user._id);

          return (
            <div
              key={user._id}
              className={`user-item ${
                String(selectedUser?._id) === String(user._id)
                  ? "active"
                  : ""
              }`}
              onClick={() => onSelectUser(user)}
            >

              <div className="user-avatar">
                {user.username?.charAt(0).toUpperCase()}
              </div>

              <div className="user-info">

                <span className="user-name">
                  {user.username}
                </span>

                <small className="user-email">
                  {user.email}
                </small>

                <small className={`user-status-text ${
                  online ? "online-text" : "offline-text"
                }`}>
                  {online ? "Online" : "Offline"}
                </small>

              </div>

              <span
                className={`status-dot ${
                  online ? "online" : "offline"
                }`}
                title={online ? "Online" : "Offline"}
              />

            </div>
          );
        })}

        {filteredUsers.length === 0 && (
          <p className="empty-text">No users found.</p>
        )}

      </div>
    </aside>
  );
};

export default Sidebar;