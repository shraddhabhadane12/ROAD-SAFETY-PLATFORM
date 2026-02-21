// Socket.io utility module — holds the io instance so routes can emit events
let io = null;

const setIO = (socketIO) => {
    io = socketIO;
};

const getIO = () => {
    return io;
};

module.exports = { setIO, getIO };
