import { ToolDefinition } from './types';

export const systemTools: ToolDefinition[] = [
  {
    name: 'open_windows_drive',
    description: 'Open a drive root in Windows File Explorer, for example E drive. Use this instead of running a shell command.',
    parameters: { type: 'OBJECT', properties: { letter: { type: 'STRING', description: 'One drive letter, such as E' } }, required: ['letter'] },
  },
  {
    name: 'open_whatsapp_chat',
    description: 'Open the WhatsApp chat for an exact Cortexa AI contact name or an international phone number.',
    parameters: { type: 'OBJECT', properties: { contact: { type: 'STRING' } }, required: ['contact'] },
  },
  {
    name: 'open_windows_app',
    description: 'Open a Windows application by its Start menu display name. For built-in locations and special cases also accepts This PC, Google Chrome, Calculator, WhatsApp and WhatsApp Desktop. Use the app name alone and wait for the launch result.',
    parameters: {
      type: 'OBJECT',
      properties: { app: { type: 'STRING', description: 'The app name shown in Windows Start, such as Notepad or Settings.' } },
      required: ['app'],
    },
  },
  {
    name: 'take_screenshot',
    description: "Take a screenshot of the user's entire screen and analyze it visually. Use this to see what is on screen, read text, verify UI state, debug visual issues, or help the user with something visible on their desktop.",
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
  },
  {
    name: 'clipboard_read',
    description: "Read the current content from the user's clipboard. Use this to see what text the user has copied, to process copied content, or to use clipboard data in a task.",
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
  },
  {
    name: 'clipboard_write',
    description: "Write text to the user's clipboard so they can paste it anywhere. Use this to copy generated content, code, URLs, or any text for the user.",
    parameters: {
      type: 'OBJECT',
      properties: {
        text: {
          type: 'STRING',
          description: 'The text to copy to the clipboard.',
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'send_notification',
    description: 'Send a Windows desktop notification to alert the user. Use this to notify the user when a background task completes, remind them of something, or send an important alert even when they are not looking at the app.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: {
          type: 'STRING',
          description: 'Short notification title (keep under 50 characters).',
        },
        body: {
          type: 'STRING',
          description: 'The notification message body.',
        },
      },
      required: ['title', 'body'],
    },
  },
];
