import { ZenCommand } from '../../lib/core/factory.js';

export default new ZenCommand('pvt')
  .setCooldown(5)
  .setCategory('convertidores')
  .requireRegistration()
  .setUsage('(responde a un video)')
  .onExecute(async (ctx) => {
    const quoted = ctx.rawMsg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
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
      const buffer = Buffer.from(await ctx.sock.downloadMedia(video, 'video'));
      if (!buffer.length) throw new Error('El video descargado está vacío.');

      await ctx.sock.sendMessage(ctx.chat, {
        video: buffer,
        mimetype: video.mimetype || 'video/mp4',
        ptv: true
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
