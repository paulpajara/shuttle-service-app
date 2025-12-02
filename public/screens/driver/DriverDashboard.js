import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { api } from "../../api/axios";

export default function DriverPassengerListScreen({ route }) {
    const { tripId } = route.params;
    const [passengers, setPassengers] = useState([]);

    const loadPassengers = async () => {
        try {
            const res = await api.get(`/rides?tripId=${tripId}`);
            setPassengers(res.data.rides || []);
        } catch (err) {
            console.log("Failed to fetch passengers:", err);
        }
    };

    useEffect(() => {
        loadPassengers();
    }, []);

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Passengers for Trip</Text>

            <FlatList
                data={passengers}
                keyExtractor={(i) => i._id}
                renderItem={({ item }) => (
                    <View style={styles.card}>
                        <Text style={styles.name}>{item.user?.name || "Unknown"}</Text>
                        <Text>Pickup: {item.pickupStop}</Text>
                        <Text>Dropoff: {item.dropoffStop}</Text>
                        <Text>Status: {item.status}</Text>
                    </View>
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 12 },
    title: { fontSize: 22, fontWeight: "bold", marginBottom: 15 },
    card: {
        padding: 12,
        borderWidth: 1,
        borderRadius: 8,
        marginBottom: 10
    },
    name: { fontSize: 18, fontWeight: "bold" }
});
