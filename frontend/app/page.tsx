"use client";

import { CloseIcon } from "@components/CloseIcon";
import { NoAgentNotification } from "@components/NoAgentNotification";
import TranscriptionView from "@components/TranscriptionView";
import {
  BarVisualizer,
  DisconnectButton,
  RoomAudioRenderer,
  RoomContext,
  VideoTrack,
  VoiceAssistantControlBar,
  useRoomContext,
  useVoiceAssistant,
} from "@livekit/components-react";
import { AnimatePresence, motion } from "framer-motion";
import { Room, RoomEvent } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ConnectionDetails } from "./api/connection-details/route";

export default function Page() {
  const [room] = useState(new Room());

  const onConnectButtonClicked = useCallback(async () => {
    const url = new URL(
      process.env.NEXT_PUBLIC_CONN_DETAILS_ENDPOINT ?? "/api/connection-details",
      window.location.origin
    );
    const response = await fetch(url.toString());
    const connectionDetailsData: ConnectionDetails = await response.json();

    await room.connect(connectionDetailsData.serverUrl, connectionDetailsData.participantToken);
    await room.localParticipant.setMicrophoneEnabled(true);
  }, [room]);

  useEffect(() => {
    room.on(RoomEvent.MediaDevicesError, onDeviceFailure);
    return () => {
      room.off(RoomEvent.MediaDevicesError, onDeviceFailure);
    };
  }, [room]);

  return (
    <main data-lk-theme="default" className="h-full grid content-center" style={{ background: "#0a0a0a" }}>
      <RoomContext.Provider value={room}>
        <div className="max-w-[480px] w-[100vw] mx-auto h-[100vh] relative">
          <CallScreen onConnect={onConnectButtonClicked} />
        </div>
      </RoomContext.Provider>
    </main>
  );
}

function CallScreen(props: { onConnect: () => void }) {
  const { state: agentState } = useVoiceAssistant();

  if (agentState === "disconnected") {
    return <IncomingCallScreen onAccept={props.onConnect} />;
  }

  if (agentState === "connecting") {
    return <ConnectingScreen />;
  }

  return <ActiveCallScreen onConnect={props.onConnect} />;
}

function IncomingCallScreen(props: { onAccept: () => void }) {
  const [ringing, setRinging] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => setRinging((r) => !r), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-full flex flex-col items-center justify-center gap-8 px-8"
    >
      {/* Profile image */}
      <motion.div
        animate={{ scale: ringing ? 1.05 : 1 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
        className="w-32 h-32 rounded-full overflow-hidden border-4 border-white/20"
      >
        <img
          src="/avatar.jpg"
          alt="Character"
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      </motion.div>

      {/* Name */}
      <div className="text-center">
        <h1 className="text-white text-2xl font-semibold">Hyunwoo</h1>
        <motion.p
          animate={{ opacity: ringing ? 1 : 0.5 }}
          transition={{ duration: 0.5 }}
          className="text-gray-400 text-sm mt-2"
        >
          Incoming video call...
        </motion.p>
      </div>

      {/* Call buttons */}
      <div className="flex gap-16 mt-8">
        {/* Decline */}
        <div className="flex flex-col items-center gap-2">
          <button
            className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center"
            onClick={() => window.close()}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.18-.29-.43-.29-.71 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/>
            </svg>
          </button>
          <span className="text-gray-400 text-xs">Decline</span>
        </div>

        {/* Accept */}
        <div className="flex flex-col items-center gap-2">
          <motion.button
            animate={{ scale: ringing ? 1.1 : 1 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center"
            onClick={props.onAccept}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z"/>
            </svg>
          </motion.button>
          <span className="text-gray-400 text-xs">Accept</span>
        </div>
      </div>
    </motion.div>
  );
}

function ConnectingScreen() {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4">
      <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white/20">
        <img src="/avatar.jpg" alt="Character" className="w-full h-full object-cover" />
      </div>
      <h1 className="text-white text-xl">Hyunwoo</h1>
      <p className="text-gray-400 text-sm">Connecting...</p>
    </div>
  );
}

function ActiveCallScreen(props: { onConnect: () => void }) {
  const { state: agentState, videoTrack, audioTrack } = useVoiceAssistant();
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCallDuration((d) => d + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="h-full flex flex-col" style={{ background: "#0a0a0a" }}>
      {/* Video area */}
      <div className="flex-1 relative">
        {videoTrack ? (
          <VideoTrack
            trackRef={videoTrack}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BarVisualizer
              state={agentState}
              barCount={5}
              trackRef={audioTrack}
              className="agent-visualizer"
              options={{ minHeight: 24 }}
            />
          </div>
        )}

        {/* Timer overlay */}
        <div className="absolute top-4 left-0 right-0 flex justify-center">
          <div className="bg-black/50 backdrop-blur-sm rounded-full px-4 py-1">
            <span className="text-white text-sm font-mono">{formatTime(callDuration)}</span>
          </div>
        </div>

        {/* Name overlay */}
        <div className="absolute top-4 left-4">
          <span className="text-white text-sm font-medium">Hyunwoo</span>
        </div>
      </div>

      {/* Transcription */}
      <div className="h-[120px] overflow-y-auto px-4">
        <TranscriptionView />
      </div>

      {/* Text input */}
      <ChatInput />

      {/* Controls */}
      <div className="flex justify-center gap-8 py-6">
        <VoiceAssistantControlBar controls={{ leave: false }} />
        <DisconnectButton>
          <div className="w-14 h-14 rounded-full bg-red-500 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
              <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.18-.29-.43-.29-.71 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/>
            </svg>
          </div>
        </DisconnectButton>
      </div>

      <RoomAudioRenderer />
      <NoAgentNotification state={agentState} />
    </div>
  );
}

function ChatInput() {
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const room = useRoomContext();

  const sendMessage = useCallback(async () => {
    if (!message.trim() || !room.localParticipant) return;
    const encoder = new TextEncoder();
    const data = encoder.encode(JSON.stringify({
      text: message.trim(),
    }));
    await room.localParticipant.publishData(data, { reliable: true });
    setMessage("");
    inputRef.current?.focus();
  }, [message, room]);

  return (
    <div className="flex gap-2 px-4 py-2">
      <input
        ref={inputRef}
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && sendMessage()}
        placeholder="Type a message..."
        className="flex-1 px-3 py-2 rounded-full bg-gray-800 text-white border border-gray-700 focus:outline-none focus:border-gray-500 text-sm"
      />
      <button
        onClick={sendMessage}
        className="px-4 py-2 bg-white text-black rounded-full text-sm font-medium"
      >
        Send
      </button>
    </div>
  );
}

function onDeviceFailure(error: Error) {
  console.error(error);
  alert(
    "Error acquiring camera or microphone permissions. Please make sure you grant the necessary permissions in your browser and reload the tab"
  );
}
