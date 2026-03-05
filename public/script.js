const socket = io();
let currentSId = null, currentChId = null, myServers = {};
const user = "User" + Math.floor(Math.random()*100);

socket.on('sync-data', (data) => {
    myServers = data;
    renderServers();
    if(currentSId) renderChannels();
});

function renderServers() {
    const bar = document.getElementById('server-bar');
    bar.innerHTML = '<button class="add-btn" onclick="addServer()">+</button>';
    Object.keys(myServers).forEach(id => {
        const div = document.createElement('div');
        div.className = `srv-icon ${currentSId === id ? 'active-srv' : ''}`;
        div.innerText = myServers[id].name[0];
        div.onclick = () => { currentSId = id; renderChannels(); };
        
        const del = document.createElement('button');
        del.className = 'del-srv'; del.innerText = 'X';
        del.onclick = (e) => { e.stopPropagation(); socket.emit('delete-server', id); };
        
        div.appendChild(del);
        bar.prepend(div);
    });
}

function renderChannels() {
    const list = document.getElementById('channel-list');
    const srv = myServers[currentSId];
    document.getElementById('server-header').innerText = srv.name;
    document.getElementById('new-ch-btn').style.display = 'block';
    list.innerHTML = '';
    
    Object.keys(srv.channels).forEach(id => {
        const div = document.createElement('div');
        div.className = `ch-item ${currentChId === id ? 'active-ch' : ''}`;
        div.innerHTML = `<span># ${srv.channels[id].name}</span>`;
        div.onclick = () => { 
            currentChId = id; 
            socket.emit('join-channel', { sId: currentSId, chId: id });
            document.getElementById('chat-header').innerText = '# ' + srv.channels[id].name;
            renderChannels();
        };
        const del = document.createElement('span');
        del.innerText = '×';
        del.onclick = (e) => { e.stopPropagation(); socket.emit('delete-channel', { sId: currentSId, chId: id }); };
        div.appendChild(del);
        list.appendChild(div);
    });
}

function addServer() { const n = prompt("Server Name?"); if(n) socket.emit('create-server', n); }
function addChannel() { const n = prompt("Channel Name?"); if(n) socket.emit('create-channel', { sId: currentSId, name: n }); }

// Chat Handlers
const input = document.getElementById('chat-input');
input.onkeypress = (e) => {
    if(e.key === 'Enter' && currentChId) {
        socket.emit('send-msg', { sId: currentSId, chId: currentChId, text: input.value, user });
        input.value = '';
    }
};

socket.on('load-msgs', (msgs) => {
    const box = document.getElementById('msgs');
    box.innerHTML = '';
    msgs.forEach(appendMsg);
});

socket.on('new-msg', appendMsg);

function appendMsg(m) {
    const box = document.getElementById('msgs');
    const div = document.createElement('div');
    div.className = 'msg';
    div.innerHTML = `<b>${m.user}</b> <span>${m.time}</span><p>${m.text}</p>`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
}

