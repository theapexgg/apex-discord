module.exports = {
  name: 'inviteCreate',
  execute(invite, client) {
    const cache = client.inviteCache?.get(invite.guild.id);
    if (cache) cache.set(invite.code, invite.uses ?? 0);
  }
};
