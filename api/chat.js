import { handleChat } from '../server/chat.mjs'

export default function chat(req, res) {
  return handleChat(req, res)
}
