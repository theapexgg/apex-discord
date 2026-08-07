module.exports = {
  name: 'inviteDelete',
  execute(invite, client) {
    const cache = client.inviteCache?.get(invite.guild.id);
    if (cache) cache.delete(invite.code);
  }
};
