import { ZenCommand } from '../../lib/core/factory.js';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';

export default new ZenCommand('pvt')
  .setCooldown(5)
  .setCategory('convertidores')
  .requireRegistration()
  .setUsage('(responde a un video)')
  .onExecute(async (ctx) => {
    const contextInfo = ctx.rawMsg.message?.extendedTextMessage?.contextInfo;
    let quoted = contextInfo?.quotedMessage;

    // Desempaquetar viewOnce / ephemeral / documentWithCaption
    quoted = quoted?.viewOnceMessageV2?.message
      || quoted?.viewOnceMessage?.message
      || quoted?.ephemeralMessage?.message
      || quoted?.documentWithCaptionMessage?.message
      || quoted;

    const video = quoted?.videoMessage;

    if (!video) {
      await ctx.react('⚠️');
      return ctx.reply(
        `『 ⚠️ 』 *VIDEO REQUERIDO*\n\n` +
        `> Respondé a un video con *${ctx.commandName}* para convertirlo en nota de video 🤔`
      );
    }

    await ctx.react('⏳');

    try {
      // Descarga correcta en Baileys
      const stream = await downloadContentFromMessage(video, 'video');
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      const buffer = Buffer.concat(chunks);

      if (!buffer.length) throw new Error('El video descargado está vacío.');

      // WhatsApp solo acepta PTV de max 60s, avisamos si es muy pesado
      if (buffer.length > 16 * 1024 * 1024) {
        await ctx.react('⚠️');
        return ctx.reply(
          `『 ⚠️ 』 *VIDEO MUY PESADO*\n\n` +
          `> El video pesa más de 16MB, WhatsApp no lo deja mandar como nota de video 😭`
        );
      }

      await ctx.sock.sendMessage(ctx.chat, {
        video: buffer,
        mimetype: video.mimetype || 'video/mp4',
        ptv: true,
        gifPlayback: false,
      }, { quoted: ctx.rawMsg });

      await ctx.react('✅');
    } catch (error) {
      console.error('[pvt] Error al crear nota de video:', error);
      await ctx.react('❌');
      return ctx.reply(
        `『 ❌ 』 *ERROR AL CREAR NOTA DE VIDEO*\n\n` +
        `> No pude procesar ese video 😭 Probá con otro.`
      );
    }
  });