import React, { useEffect, useState, useContext } from "react";
import { View, Text, StyleSheet } from "react-native";
import { api } from "../../api/axios";
import socket from "../../api/socket";
import AuthContext from "../../context/AuthContext";

export default function RideStatusScreen({ route }) {
    const { rideId } = route.params || {};
    const { user } = useContext(AuthContext);
    const [ride, setRide] = useState(null);

    const fetchRide = async () => {
        try {
            const res = await api.get(`/rides?userId=${user._id}`);
            setRide(res.data[0]);
        } catch (err) {
            console.log("Ride fetch error:", err);
        }
    };

    useEffect(() => {
        fetchRide();

        socket.on("ride:booked", fetchRide);
        socket.on("ride:boarded", fetchRide);
        socket.on("ride:completed", fetchRide);

        return () => {
            socket.off("ride:booked");
            socket.off("ride:boarded");
            socket.off("ride:completed");
        };
    }, []);

    if (!ride) {
        return (
            <View style={styles.container}>
                <Text style={styles.text}>No active ride</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Current Ride Status</Text>
            <Text style={styles.status}>{ride.status}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 22, fontWeight: "bold", marginBottom: 20 },
    status: { fontSize: 28, fontWeight: "bold", color: "green" },
    text: { fontSize: 18 }
});
