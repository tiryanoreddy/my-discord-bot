import { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import dotenv from 'dotenv';
dotenv.config();

const commands = [
  new SlashCommandBuilder()
    .setName('addxp')
    .setDescription('Add XP to a user')
    .addUserOption(o => o.setName('user').setDescription('User to add XP to').setRequired(true))
    .addIntegerOption(o => o.setName('amount').setDescription('Amount of XP to add').setRequired(true)),

  new SlashCommandBuilder()
    .setName('setxp')
    .setDescription('Set XP for a user')
    .addUserOption(o => o.setName('user').setDescription('User to set XP for').setRequired(true))
    .addIntegerOption(o => o.setName('amount').setDescription('Amount of XP to set').setRequired(true)),

  new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Show top 10 users by XP'),

  new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Show your rank and XP')
    .addUserOption(o => o.setName('user').setDescription('User to check')),

  new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Bulk delete messages (admin only)')
    .addIntegerOption(o => o.setName('amount').setDescription('Number of messages to delete').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  new SlashCommandBuilder()
    .setName('setwelcome')
    .setDescription('Set the welcome channel (admin only)')
    .addChannelOption(o => o.setName('channel').setDescription('Channel to send welcomes in').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Verify yourself (used by welcome button)'),

  new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a user (admin)')
    .addUserOption(o => o.setName('user').setDescription('User to kick').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason')),

  new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a user (admin)')
    .addUserOption(o => o.setName('user').setDescription('User to ban').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason')),

  new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a user')
    .addUserOption(o => o.setName('user').setDescription('User to warn').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason')),

  new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Mute a user (minutes)')
    .addUserOption(o => o.setName('user').setDescription('User to mute').setRequired(true))
    .addIntegerOption(o => o.setName('minutes').setDescription('Duration in minutes').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
].map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN!);
async function register() {
  if (!process.env.CLIENT_ID || !process.env.GUILD_ID) {
    console.error('Missing CLIENT_ID or GUILD_ID in env');
    process.exit(1);
  }
  try {
    await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands });
    console.log('Registered commands.');
  } catch (e) {
    console.error('Failed to register commands:', e);
  }
}
register();
