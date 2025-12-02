import React, {useCallback, useEffect, useState} from "react";
import {useSocket} from "../context/SocketProvider";
import {useNavigate} from "react-router-dom";

const LobbyScreen = () => {
  const [email, setEmail] = useState("");
  const [room, setRoom] = useState("");
  const navigate = useNavigate();

  const socket = useSocket();

  console.log("Socket:", socket);

  const handleSubmitForm = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      console.log("Joining room:", email, room);
      socket?.emit("room:join", {email, room});
    },
    [email, socket, room]
  );

  const handleJoinRoom = useCallback(
    (data: {email: string; room: string}) => {
      const {email, room} = data;
      console.log("Room joined successfully:", email, room);
      navigate(`/room/${room}`);
    },
    [navigate]
  );

  useEffect(() => {
    socket?.on("room:join", handleJoinRoom);

    return () => {
      socket?.off("room:join", handleJoinRoom);
    };
  }, [socket, handleJoinRoom]);

  return (
    <div>
      <h1>Lobby</h1>
      <form onSubmit={handleSubmitForm}>
        <label htmlFor="email">Email ID</label>
        <input
          type="text"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email ID"
          id="email"
        />
        <br />
        <label htmlFor="room">Room NO</label>
        <input
          type="text"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
          placeholder="Room ID"
          id="room"
        />
        <br />
        <button type="submit">Join</button>
      </form>
    </div>
  );
};

export default LobbyScreen;
