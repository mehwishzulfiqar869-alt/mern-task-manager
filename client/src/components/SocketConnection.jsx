
import { useEffect } from "react";
import { useSelector } from "react-redux";
import socket from "../socket";

const SocketConnection = () => {
  const { token, isAuthenticated } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (isAuthenticated && token) {
      socket.auth = { token };
      socket.connect();
    } else {
      socket.disconnect();
    }

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, token]);

  return null;
};

export default SocketConnection;
