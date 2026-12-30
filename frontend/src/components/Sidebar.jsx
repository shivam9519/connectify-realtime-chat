import { useState } from "react";

const Sidebar = ({ users, selectedUser, onSelectUser, currentUser, onLogout }) => {
  const [search, setSearch] = useState("");

  const filteredUsers = users.filter((user) =>
    user.username.toLowerCase().includes(search.toLowerCase())
  );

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
      </div>

      <input
        className="search-input"
        placeholder="Search users..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <h3>People</h3>

      <div className="users-list">
        {filteredUsers.map((user) => (
          <div
            key={user._id}
            className={`user-item ${
              selectedUser?._id === user._id ? "active" : ""
            }`}
            onClick={() => onSelectUser(user)}
          >
            <div className="user-avatar">
              {user.username.charAt(0).toUpperCase()}
            </div>

            <span>{user.username}</span>
          </div>
        ))}

        {filteredUsers.length === 0 && (
          <p className="empty-text">No users found.</p>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;