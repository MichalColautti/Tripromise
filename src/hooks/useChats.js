import { useEffect, useState } from "react";

import {
  subscribeChat,
  subscribeChats,
  subscribeMessages,
} from "../services/chatService";
import useAuth from "./useAuth";

export function useChats() {
  const { user } = useAuth();
  const [state, setState] = useState({ chats: [], isLoaded: false });
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      return undefined;
    }
    return subscribeChats(
      userId,
      (chats) => setState({ chats, isLoaded: true }),
      () => setState({ chats: [], isLoaded: false }),
    );
  }, [userId]);

  return state;
}

export function useChat(chatId) {
  const [chat, setChat] = useState(null);

  useEffect(() => {
    if (!chatId) {
      return undefined;
    }
    return subscribeChat(chatId, setChat, () => setChat(null));
  }, [chatId]);

  return chat;
}

export function useChatMessages(chatId) {
  const [state, setState] = useState({
    messages: [],
    isLoading: true,
    error: "",
  });

  useEffect(() => {
    if (!chatId) {
      return undefined;
    }
    return subscribeMessages(
      chatId,
      (messages) => setState({ messages, isLoading: false, error: "" }),
      () =>
        setState({
          messages: [],
          isLoading: false,
          error: "Messages could not be loaded.",
        }),
    );
  }, [chatId]);

  return state;
}
