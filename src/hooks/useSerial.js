import { useState, useRef, useEffect } from 'react';

export function useSerial() {
  const [port, setPort] = useState(null);
  const [connected, setConnected] = useState(false);
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  
  // Track continuous buffer from serial
  const bufferRef = useRef('');
  const readerRef = useRef(null);
  const keepReadingRef = useRef(true);

  // Expected format: voltage,current,pf,realPower,reactivePower,apparentPower,[energy],[bill]
  const parseLine = (line) => {
    const parts = line.split(',');
    if (parts.length >= 6) {
      const parsedData = {
        time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: "numeric", minute: "numeric", second: "numeric" }),
        voltage: parseFloat(parts[0]),
        current: parseFloat(parts[1]),
        pf: parseFloat(parts[2]),
        realPower: parseFloat(parts[3]),
        reactivePower: parseFloat(parts[4]),
        apparentPower: parseFloat(parts[5]),
        energy: parts.length >= 8 ? parseFloat(parts[6]) : 0,
        bill: parts.length >= 8 ? parseFloat(parts[7]) : 0
      };
      
      // Basic validation to ignore corrupted data lines
      if (!isNaN(parsedData.voltage) && !isNaN(parsedData.current)) {
        setData(parsedData);
        setHistory(prev => {
          const newHistory = [...prev, parsedData];
          // Keep last 30 data points
          if (newHistory.length > 30) {
            newHistory.shift();
          }
          return newHistory;
        });
      }
    }
  };

  const connect = async () => {
    try {
      if (!('serial' in navigator)) {
        alert('Web Serial API not supported in this browser. Please use Chrome or Edge.');
        return;
      }
      
      // Request port from user
      const selectedPort = await navigator.serial.requestPort();
      
      // Open port (Arduino standard is usually 9600 for typical setups, adjust if needed)
      // The user's code uses 9600: Serial.begin(9600);
      await selectedPort.open({ baudRate: 9600 });
      
      setPort(selectedPort);
      setConnected(true);
      keepReadingRef.current = true;
      
      readLoop(selectedPort);
      
    } catch (error) {
      console.error('Error connecting to serial port:', error);
      alert('Failed to connect to the device.');
    }
  };

  const disconnect = async () => {
    keepReadingRef.current = false;
    if (readerRef.current) {
      await readerRef.current.cancel();
    }
    if (port) {
      try {
        await port.close();
      } catch (e) {
        console.error(e);
      }
    }
    setPort(null);
    setConnected(false);
  };

  const readLoop = async (activePort) => {
    while (activePort.readable && keepReadingRef.current) {
      readerRef.current = activePort.readable.getReader();
      try {
        while (true) {
          const { value, done } = await readerRef.current.read();
          if (done) {
            break; // Reader cancelled
          }
          if (value) {
            // value is a Uint8Array
            const chunk = new TextDecoder().decode(value);
            bufferRef.current += chunk;
            
            // Process lines
            let lines = bufferRef.current.split('\n');
            // Last element might be incomplete, keep it in buffer
            bufferRef.current = lines.pop();
            
            for (let line of lines) {
              line = line.trim();
              if (line) {
                parseLine(line);
              }
            }
          }
        }
      } catch (error) {
        console.error('Read loop error:', error);
      } finally {
        readerRef.current.releaseLock();
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (connected) {
        disconnect();
      }
    };
  }, [connected]);

  return { connected, data, history, connect, disconnect };
}
