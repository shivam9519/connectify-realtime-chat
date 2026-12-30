import "dotenv/config";
import { io } from "socket.io-client";

const URL = "http://localhost:5000";

const conversationId = process.env.TEST_CONVERSATION_ID;
const ramToken = process.env.RAM_TOKEN;
const shyamToken = process.env.SHYAM_TOKEN;

// Validate environment variables
if (!conversationId || !ramToken || !shyamToken) {
  console.error("Missing environment variables. Check your .env file.");
  process.exit(1);
}

// Create two socket clients
const ram = io(URL, {
  auth: {
    token: ramToken
  }
});

const shyam = io(URL, {
  auth: {
    token: shyamToken
  }
});

let ramJoined = false;
let shyamJoined = false;
let messageSent = false;

// Connection errors
ram.on("connect_error", (error) => {
  console.error("Ram connection error:", error.message);
});

shyam.on("connect_error", (error) => {
  console.error("Shyam connection error:", error.message);
});

// Join conversation
function joinConversation(socket, username) {
  socket.emit("join_conversation", conversationId, (response) => {
    console.log(`${username} join response:`, response);

    if (!response.success) {
      return;
    }

    if (username === "Ram") {
      ramJoined = true;
    }

    if (username === "Shyam") {
      shyamJoined = true;
    }

    sendTestMessage();
  });
}

// Send message after both users join
function sendTestMessage() {
  if (ramJoined && shyamJoined && !messageSent) {
    messageSent = true;

    console.log("\nRam is sending a message...");

    ram.emit(
      "send_message",
      {
        conversationId,
        content: "Hello Shyam! Real-time messaging is working!"
      },
      (response) => {
        console.log("Send response:", response);
      }
    );
  }
}

// Listen for incoming messages
shyam.on("receive_message", (message) => {
  console.log("\nSHYAM RECEIVED MESSAGE:");
  console.log(message);

  console.log("\nSUCCESS: Real-time messaging is working!");

  setTimeout(() => {
    ram.disconnect();
    shyam.disconnect();
    process.exit(0);
  }, 1000);
});

// Connections
ram.on("connect", () => {
  console.log("Ram connected:", ram.id);
  joinConversation(ram, "Ram");
});

shyam.on("connect", () => {
  console.log("Shyam connected:", shyam.id);
  joinConversation(shyam, "Shyam");
});