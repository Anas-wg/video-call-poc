import json
import logging
import os

from dotenv import load_dotenv
from PIL import Image

from livekit.agents import Agent, AgentSession, JobContext, RoomInputOptions, WorkerOptions, WorkerType, cli
from livekit.plugins import hedra, openai

logger = logging.getLogger("hedra-avatar-example")
logger.setLevel(logging.INFO)

load_dotenv(".env.local")


async def entrypoint(ctx: JobContext):
    session = AgentSession(
        # List of voices here: https://www.openai.fm/
        llm=openai.realtime.RealtimeModel(voice="ash"),
    )

    # upload an avatar image or use an avatar id from hedra
    avatar_image = Image.open(os.path.join(os.path.dirname(__file__), "assets/img_reference_face.jpg"))
    hedra_avatar = hedra.AvatarSession(avatar_image=avatar_image)
    await hedra_avatar.start(session, room=ctx.room)

    await session.start(
        agent=Agent(instructions="You are a friendly assistant. Always speak in English only. Keep your responses short and conversational."),
        room=ctx.room,
        room_input_options=RoomInputOptions(text_enabled=True),
    )

    # Handle text messages from frontend
    @ctx.room.on("data_received")
    def on_data(data, participant, kind):
        try:
            msg = json.loads(data.decode("utf-8"))
            if "text" in msg:
                logger.info(f"Text message: {msg['text']}")
                session.generate_reply(instructions=f"The user typed: {msg['text']}. Respond naturally in English.")
        except Exception as e:
            logger.error(f"Error handling data: {e}")

    session.generate_reply(instructions="Say hello to the user in English")


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint, worker_type=WorkerType.ROOM))
