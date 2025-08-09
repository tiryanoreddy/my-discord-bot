import dotenv from 'dotenv';
dotenv.config();
import { Client, GatewayIntentBits, Partials, CommandInteraction, GuildMember, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChannelType, AttachmentBuilder } from 'discord.js';
import fs from 'fs';
import path from 'path';

const NEON_BLUE = 0x00E5FF; // neon-tech blue
const BASE_XP = 100;
const WELCOME_CHANNEL_NAME = 'welcome'; // locked channel name

const DATA_DIR = path.join(__dirname);
const XP_FILE = path.join(DATA_DIR, 'xpData.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const VERIF_FILE = path.join(DATA_DIR, 'verificationData.json');
const BANNER_PATH = path.join(__dirname, '..', 'assets', 'banner.gif');

function ensure(file: string, initial='{}') {
  if (!fs.existsSync(file)) fs.writeFileSync(file, initial);
}
ensure(XP_FILE); ensure(SETTINGS_FILE); ensure(VERIF_FILE);

let xpData: Record<string, { xp: number; level: number; lastXP?: number }> = JSON.parse(fs.readFileSync(XP_FILE,'utf8') || '{}');
let settings: Record<string, any> = JSON.parse(fs.readFileSync(SETTINGS_FILE,'utf8') || '{}');
let verif: Record<string, any> = JSON.parse(fs.readFileSync(VERIF_FILE,'utf8') || '{}');

function saveAll() {
  fs.writeFileSync(XP_FILE, JSON.stringify(xpData, null, 2));
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
  fs.writeFileSync(VERIF_FILE, JSON.stringify(verif, null, 2));
}
function key(gid: string, uid: string){ return `${gid}-${uid}`; }
function levelFromXp(xp:number){ return Math.floor(xp/BASE_XP); }

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent], partials: [Partials.Channel] });

client.once('ready', ()=>{ console.log('Ready -', client.user?.tag); });

// Random welcome lines
const welcomes = [
  '⚡ A wild {user} appeared!',
  '💙 {user}, boot sequence complete — welcome aboard!',
  '✨ Hey {user}, the network’s brighter with you here!',
  '💾 {user} just joined the data stream!',
  '🔹 Welcome {user}! Initializing your server experience...'
];
function pickWelcome(userTag:string){ return welcomes[Math.floor(Math.random()*welcomes.length)].replace('{user}', userTag); }

client.on('guildMemberAdd', async (member)=>{
  try {
    const guild = member.guild;
    // find welcome channel by name locked to 'welcome'
    const chan = guild.channels.cache.find(c => c.type === ChannelType.GuildText && c.name === WELCOME_CHANNEL_NAME);
    if (!chan) return;
    // ensure New Member role exists
    let nmRole = guild.roles.cache.find(r => r.name === 'New Member');
    if (!nmRole) {
      nmRole = await guild.roles.create({ name: 'New Member', color: NEON_BLUE }).catch(()=>null);
    }
    if (nmRole) await member.roles.add(nmRole).catch(()=>null);

    const bannerExists = fs.existsSync(path.join(__dirname, '..', 'assets', 'banner.gif'));
    const attachment = bannerExists ? new AttachmentBuilder(path.join(__dirname, '..', 'assets', 'banner.gif')) : undefined;

    const embed = new EmbedBuilder()
      .setTitle(`Welcome to ${guild.name}!`)
      .setDescription(pickWelcome(member.toString()) + "\n\nGlad you made it — let’s have some fun!")
      .setColor(NEON_BLUE)
      .setFooter({ text: 'Enjoy your stay ✨' });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId('verify_button').setLabel('Verify').setStyle(ButtonStyle.Primary)
    );

    if (attachment) {
      await (chan as any).send({ embeds: [embed], components: [row], files: [attachment] });
    } else {
      await (chan as any).send({ embeds: [embed], components: [row] });
    }
  } catch (e) {
    console.error('welcome error', e);
  }
});

client.on('messageCreate', async (message) => {
  try {
    if (message.author.bot || !message.guild) return;
    // XP on text messages with 60s cooldown per user per guild
    const gid = message.guild.id;
    const uid = message.author.id;
    const k = key(gid, uid);
    xpData[k] = xpData[k] || { xp: 0, level: 0, lastXP: 0 };
    const now = Date.now();
    if ((now - (xpData[k].lastXP || 0)) >= 60_000) {
      const gain = Math.floor(Math.random() * 10) + 5; // 5-14 XP
      xpData[k].xp += gain;
      xpData[k].lastXP = now;
      const newL = levelFromXp(xpData[k].xp);
      if (newL > xpData[k].level) xpData[k].level = newL;
      saveAll();
    }
  } catch (e) {
    console.error('message xp error', e);
  }
});

client.on('interactionCreate', async (interaction)=>{
  try {
    if (interaction.isButton() && interaction.customId === 'verify_button') {
      verif[interaction.user.id] = { verified: true };
      saveAll();
      await interaction.reply({ content: 'You are now verified!', ephemeral: true });
      return;
    }
    if (!interaction.isCommand()) return;
    const cmd = interaction as CommandInteraction;
    const { commandName, options, guild } = cmd;
    if (!guild) { await cmd.reply({ content: 'Commands must be used in a server.', ephemeral: true }); return; }

    if (commandName === 'setwelcome') {
      if (!cmd.memberPermissions?.has(PermissionFlagsBits.Administrator)) { await cmd.reply({ content: 'Admin only.', ephemeral: true }); return; }
      const channel = options.getChannel('channel', true);
      settings[guild.id] = settings[guild.id] || {};
      settings[guild.id].welcomeChannelId = channel.id;
      saveAll();
      await cmd.reply({ content: `Welcome channel set to <#${channel.id}>`, ephemeral: true });
      return;
    }

    if (commandName === 'verify') {
      verif[cmd.user.id] = { verified: true };
      saveAll();
      await cmd.reply({ content: 'You are now verified!', ephemeral: true });
      return;
    }

    if (commandName === 'addxp') {
      const user = options.getUser('user', true);
      const amount = options.getInteger('amount', true);
      const k = key(guild.id, user.id);
      xpData[k] = xpData[k] || { xp: 0, level: 0 };
      xpData[k].xp += amount;
      const newL = levelFromXp(xpData[k].xp);
      if (newL > xpData[k].level) xpData[k].level = newL;
      saveAll();
      await cmd.reply({ content: `${amount} XP added to ${user.username}. Total: ${xpData[k].xp} (Level ${xpData[k].level})` });
      return;
    }

    if (commandName === 'setxp') {
      const user = options.getUser('user', true);
      const amount = options.getInteger('amount', true);
      const k = key(guild.id, user.id);
      xpData[k] = { xp: amount, level: levelFromXp(amount) };
      saveAll();
      await cmd.reply({ content: `Set ${user.username}'s XP to ${amount} (Level ${xpData[k].level})`, ephemeral: true });
      return;
    }

    if (commandName === 'leaderboard') {
      const entries = Object.keys(xpData).filter(k=>k.startsWith(guild.id+'-')).map(k=>({ userId: k.split('-')[1], xp: xpData[k].xp })).sort((a,b)=>b.xp-a.xp).slice(0,10);
      const fields = [];
      for (let i=0;i<entries.length;i++) {
        const e = entries[i];
        const userTag = await client.users.fetch(e.userId).then(u=>u.tag).catch(()=>e.userId);
        fields.push({ name: `#${i+1} — ${userTag}`, value: `${e.xp} XP`, inline: false });
      }
      const embed = new EmbedBuilder().setTitle('Leaderboard — Top 10').setColor(NEON_BLUE).addFields(fields);
      await cmd.reply({ embeds: [embed] });
      return;
    }

    if (commandName === 'rank') {
      const user = options.getUser('user') || cmd.user;
      const k = key(guild.id, (user as any).id);
      const data = xpData[k] || { xp: 0, level: 0 };
      const embed = new EmbedBuilder().setTitle(`${(user as any).username || (user as any).tag}'s Rank`).setColor(NEON_BLUE)
        .addFields([{ name: 'XP', value: `${data.xp}`, inline: true }, { name: 'Level', value: `${data.level}`, inline: true }]);
      await cmd.reply({ embeds: [embed] });
      return;
    }

    if (commandName === 'clear') {
      const amount = options.getInteger('amount', true);
      if (!cmd.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) { await cmd.reply({ content: 'Missing Manage Messages permission.', ephemeral: true }); return; }
      if (cmd.channel?.isTextBased()) {
        const fetched = await cmd.channel.messages.fetch({ limit: amount });
        await cmd.channel.bulkDelete(fetched);
        await cmd.reply({ content: `Deleted ${fetched.size} messages.`, ephemeral: true });
      } else {
        await cmd.reply({ content: 'Cannot delete here.', ephemeral: true });
      }
      return;
    }

    if (commandName === 'kick') {
      const user = options.getUser('user', true);
      const reason = options.getString('reason') || 'No reason';
      if (!cmd.memberPermissions?.has(PermissionFlagsBits.KickMembers)) { await cmd.reply({ content: 'Missing permission', ephemeral: true }); return; }
      const m = await guild.members.fetch((user as any).id).catch(()=>null);
      if (!m) { await cmd.reply({ content: 'Member not found', ephemeral: true }); return; }
      await m.kick(reason).catch(e=>console.error(e));
      await cmd.reply({ content: `Kicked ${(user as any).username || (user as any).tag}`, ephemeral: true });
      return;
    }

    if (commandName === 'ban') {
      const user = options.getUser('user', true);
      const reason = options.getString('reason') || 'No reason';
      if (!cmd.memberPermissions?.has(PermissionFlagsBits.BanMembers)) { await cmd.reply({ content: 'Missing permission', ephemeral: true }); return; }
      await guild.members.ban((user as any).id, { reason }).catch(e=>console.error(e));
      await cmd.reply({ content: `Banned ${(user as any).username || (user as any).tag}`, ephemeral: true });
      return;
    }

    if (commandName === 'warn') {
      const user = options.getUser('user', true);
      const reason = options.getString('reason') || 'No reason';
      verif[user.id] = verif[user.id] || {};
      verif[user.id].warnings = (verif[user.id].warnings || 0) + 1;
      saveAll();
      await cmd.reply({ content: `Warned ${(user as any).username || (user as any).tag}. Total warnings: ${verif[user.id].warnings}`, ephemeral: true });
      return;
    }

    if (commandName === 'mute') {
      const user = options.getUser('user', true);
      const minutes = options.getInteger('minutes', true);
      if (!cmd.memberPermissions?.has(PermissionFlagsBits.ModerateMembers)) { await cmd.reply({ content: 'Missing permission', ephemeral: true }); return; }
      const member = await guild.members.fetch((user as any).id).catch(()=>null);
      if (!member) { await cmd.reply({ content: 'Member not found', ephemeral: true }); return; }
      await member.timeout(minutes * 60 * 1000).catch(e=>console.error(e));
      await cmd.reply({ content: `Muted ${(user as any).username || (user as any).tag} for ${minutes} minutes`, ephemeral: true });
      return;
    }

  } catch (e) {
    console.error('Interaction error', e);
    try { if (interaction.isCommand()) await interaction.reply({ content: 'Command failed.', ephemeral: true }); } catch(e){};
  }
});

client.login(process.env.DISCORD_TOKEN);
