const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

// In-memory Database Structure
let data = {
    servers: {} // { id: { name: "", owner: "", channels: { id: { name: "", msgs: [] } } } }
};

io.on('connection', (socket) => {
    // Initial Sync
    socket.emit('sync-data', data.servers);

    // --- SERVER LOGIC ---
    socket.on('create-server', (name) => {
        const sId = 'srv_' + Date.now();
        data.servers[sId] = {
            name: name,
            owner: socket.id,
            channels: { 'ch_gen': { name: 'general', msgs: [] } }
        };
        io.emit('sync-data', data.servers);
    });

    socket.on('delete-server', (sId) => {
        if (data.servers[sId]?.owner === socket.id) {
            delete data.servers[sId];
            io.emit('sync-data', data.servers);
        }
    });

    // --- CHANNEL LOGIC ---
    socket.on('create-channel', ({ sId, name }) => {
        const chId = 'ch_' + Date.now();
        data.servers[sId].channels[chId] = { name: name, msgs: [] };
        io.emit('sync-data', data.servers);
    });

    socket.on('delete-channel', ({ sId, chId }) => {
        if (data.servers[sId]?.owner === socket.id) {
            delete data.servers[sId].channels[chId];
            io.emit('sync-data', data.servers);
        }
    });

    // --- CHAT LOGIC ---
    socket.on('join-channel', ({ sId, chId }) => {
        const room = `${sId}-${chId}`;
        socket.rooms.forEach(r => socket.leave(r));
        socket.join(room);
        if (data.servers[sId]?.channels[chId]) {
            socket.emit('load-msgs', data.servers[sId].channels[chId].msgs);
        }
    });

    socket.on('send-msg', ({ sId, chId, text, user }) => {
        const msg = { user, text, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) };
        data.servers[sId].channels[chId].msgs.push(msg);
        io.to(`${sId}-${chId}`).emit('new-msg', msg);
    });
});

server.listen(3000, () => console.log('Discord running at http://localhost:3000'));

