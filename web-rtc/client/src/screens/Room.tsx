import React, {useCallback, useEffect, useRef, useState} from "react";
import {useSocket} from "../context/SocketProvider";
import peer from "../services/peer";

const Room = () => {
  const socket = useSocket();
  const [remoteSocketId, setRemoteSocketId] = useState<string | null>(null);
  const [myStream, setMyStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const handleUserJoined = useCallback((data: {email: string; id: string}) => {
    const {email, id} = data;
    console.log(`Email ${email} joined room. `);
    setRemoteSocketId(id);
  }, []);

  const handleCallUser = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true,
    });

    // Add tracks FIRST
    stream.getTracks().forEach((track) => {
      peer.peer?.addTrack(track, stream);
    });

    // THEN create offer (this will include the track info)
    const offer = await peer.getOffer();

    socket?.emit("user:call", {
      to: remoteSocketId,
      offer,
    });
    setMyStream(stream);
  }, [remoteSocketId, socket]);

  const handleIncomingCall = useCallback(
    async ({from, offer}: {from: string; offer: RTCSessionDescriptionInit}) => {
      setRemoteSocketId(from);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });

      setMyStream(stream);
      console.log(`Incoming call from ${from} with offer ${offer}`);

      // Add tracks to peer connection
      stream.getTracks().forEach((track) => {
        peer.peer?.addTrack(track, stream);
      });
      const answer = await peer.getAnswer(offer);
      socket?.emit("call:accepted", {to: from, answer});
    },
    [socket]
  );

  const sendStreams = useCallback(() => {
    if (myStream) {
      for (const track of myStream?.getTracks()) {
        console.log(track, "found tracks.");
        peer.peer?.addTrack(track, myStream);
      }
    }
  }, [myStream]);

  const handleCallAccepted = useCallback(
    ({from, answer}: {from: string; answer: RTCSessionDescriptionInit}) => {
      peer.setLocalDescription(answer);
      console.log("Call accepted.");
    },
    [sendStreams]
  );

  const handleNegotiationneeded = useCallback(async () => {
    const offer = await peer.getOffer();
    socket?.emit("peer:negotiationneeded", {offer, to: remoteSocketId});
  }, [remoteSocketId, socket]);

  useEffect(() => {
    peer.peer?.addEventListener("negotiationneeded", handleNegotiationneeded);

    return () => {
      peer.peer?.removeEventListener(
        "negotiationneeded",
        handleNegotiationneeded
      );
    };
  }, [handleNegotiationneeded]);

  const handleNegotiationNeededIncoming = useCallback(
    async ({from, offer}: {from: string; offer: RTCSessionDescriptionInit}) => {
      const answer = await peer.getAnswer(offer);

      socket?.emit("peer:negotiationdone", {to: from, answer});
    },
    [socket]
  );

  const handleNegotiationFinal = useCallback(
    async ({answer}: {answer: RTCSessionDescriptionInit}) => {
      await peer.setLocalDescription(answer);
    },
    []
  );

  useEffect(() => {
    peer.peer?.addEventListener("track", (ev) => {
      const incomingStream = ev.streams[0];
      setRemoteStream(incomingStream);
    });
  }, []);

  useEffect(() => {
    socket?.on("user:joined", handleUserJoined);
    socket?.on("incoming:call", handleIncomingCall);
    socket?.on("call:accepted", handleCallAccepted);
    socket?.on("peer:negotiationneeded", handleNegotiationNeededIncoming);
    socket?.on("peer:negotiationfinal", handleNegotiationFinal);

    return () => {
      socket?.off("user:joined", handleUserJoined);
      socket?.off("incoming:call", handleIncomingCall);
      socket?.off("call:accepted", handleCallAccepted);
      socket?.off("peer:negotiationneeded", handleNegotiationNeededIncoming);
      socket?.off("peer:negotiationfinal", handleNegotiationFinal);
    };
  }, [
    socket,
    handleUserJoined,
    handleIncomingCall,
    handleCallAccepted,
    handleNegotiationNeededIncoming,
    handleNegotiationFinal,
  ]);

  return (
    <div>
      <h3>{remoteSocketId ? "Connected" : "Nobody is in the room."}</h3>

      {remoteSocketId && <button onClick={handleCallUser}>Call</button>}

      {myStream && <button onClick={sendStreams}>Send Stream</button>}

      {myStream && (
        <>
          <h1>My stream</h1>
          <video
            ref={(video) => {
              if (video && myStream) {
                video.srcObject = myStream;
              }
            }}
            autoPlay
            playsInline
            muted
            style={{width: "300px"}}
          />
        </>
      )}

      {remoteStream && (
        <>
          <h1>Remote Stream</h1>
          <video
            ref={(video) => {
              if (video && remoteStream) {
                video.srcObject = remoteStream;
              }
            }}
            autoPlay
            playsInline
            style={{width: "300px"}}
          />
        </>
      )}
    </div>
  );
};

export default Room;
