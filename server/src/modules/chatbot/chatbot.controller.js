import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { generateChatReply } from './chatbot.service.js';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 10;

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) {
    return [];
  }
  return rawHistory
    .filter(
      (turn) =>
        turn &&
        typeof turn.content === 'string' &&
        turn.content.trim().length > 0 &&
        (turn.role === 'user' || turn.role === 'assistant')
    )
    .slice(-MAX_HISTORY_ITEMS)
    .map((turn) => ({ role: turn.role, content: turn.content.trim().slice(0, MAX_MESSAGE_LENGTH) }));
}

export const sendMessage = asyncHandler(async (req, res) => {
  const { message, history } = req.body;

  if (typeof message !== 'string' || message.trim().length === 0) {
    throw ApiError.badRequest('A message is required.');
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    throw ApiError.badRequest(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
  }

  const reply = await generateChatReply({
    message: message.trim(),
    history: sanitizeHistory(history),
    userRole: req.user?.role,
  });

  new ApiResponse(200, { reply }, 'MyPetBot replied').send(res);
});
