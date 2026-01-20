import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
    audioRef: React.RefObject<HTMLAudioElement>;
    isPlaying: boolean;
    barColor?: string;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
    audioRef,
    isPlaying,
    barColor = '#4f46e5' // Indigo-600
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number>();
    const analyserRef = useRef<AnalyserNode>();
    const sourceRef = useRef<MediaElementAudioSourceNode>();
    const audioContextRef = useRef<AudioContext>();

    useEffect(() => {
        if (!audioRef.current) return;

        // Initialize Audio Context
        if (!audioContextRef.current) {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            audioContextRef.current = new AudioContext();
            analyserRef.current = audioContextRef.current.createAnalyser();
            analyserRef.current.fftSize = 256; // Controls the number of bars

            // Handle cross-origin issues if audio is from a different domain (conceptually)
            // For blob URLs usage, it's usually fine.
            if (audioRef.current) {
                try {
                    sourceRef.current = audioContextRef.current.createMediaElementSource(audioRef.current);
                    sourceRef.current.connect(analyserRef.current);
                    analyserRef.current.connect(audioContextRef.current.destination);
                } catch (e) {
                    console.warn("MediaElementAudioSourceNode creation failed", e);
                }
            }
        }

        return () => {
            // Cleanup is tricky with audio contexts as they are heavy, 
            // but typically we keep it alive or close it if the component unmounts entirely.
            // We won't close it here to avoid re-creation lag, but cancellations are good.
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [audioRef]);

    useEffect(() => {
        if (isPlaying && audioContextRef.current?.state === 'suspended') {
            audioContextRef.current.resume();
        }
    }, [isPlaying]);

    const draw = () => {
        if (!canvasRef.current || !analyserRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        analyserRef.current.getByteFrequencyData(dataArray);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const width = canvas.width;
        const height = canvas.height;
        const barWidth = (width / bufferLength) * 2.5;
        let barHeight;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
            barHeight = (dataArray[i] / 255) * height;

            // Create gradient
            const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
            gradient.addColorStop(0, barColor);
            gradient.addColorStop(1, '#a855f7'); // Purple-500

            ctx.fillStyle = gradient;

            // Draw rounded bars
            ctx.beginPath();
            ctx.roundRect(x, height - barHeight, barWidth, barHeight, [4, 4, 0, 0]);
            ctx.fill();

            x += barWidth + 1;
        }

        animationRef.current = requestAnimationFrame(draw);
    };

    useEffect(() => {
        if (isPlaying) {
            draw();
        } else {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
            // Optional: Clear canvas or draw "flat" line
            if (canvasRef.current && canvasRef.current.getContext('2d')) {
                // Keep the last frame or clear? Let's clear for now or draw a flat line.
                // Actually, let's keep drawing so it fades out naturally if we wanted, 
                // but simpler to just stop or draw one "zero" frame.
                draw(); // Draw once to update to silence (zeros)
            }
        }
    }, [isPlaying]);

    return (
        <canvas
            ref={canvasRef}
            width={600}
            height={100}
            className="w-full h-24 rounded-lg bg-black/5 dark:bg-black/20 backdrop-blur-sm"
        />
    );
};
