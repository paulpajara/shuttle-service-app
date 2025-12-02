import React, { useEffect, useState, useContext } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { api } from "../../api/axios";
import AuthContext from "../../context/AuthContext";

/**
 * Shows list of passengers booked for the driver's current trip
 * Endpoint: GET /api/rides?tripId=<tripId>
 */
export default function DriverPassengerListScreen({ route }) {
    const { tripId } = route.params;
    const { user } = useContext(AuthContext);
    const [rides, setRides] = useState([]);

    const fetchPassengers = async () => {
        try {
            const res = await api.get(`/rides?tripId=${tripId}`);
            setRides(res.data.rides || []);
        } catch (err) {
            console.log("Passenger list error:", err);
        }
    };

    useEffect(() => {
        fetchPassengers();
    }, []);

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Passengers for Current Trip</Text>

            <FlatList
                data={rides}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                    <View style={styles.card}>
                        <Text style={styles.name}>{item.passenger?.name}</Text>
                        <Text>Pickup: {item.pickupStop}</Text>
                        <Text>Dropoff: {item.dropoffStop}</Text>
                        <Text>Status: {item.status}</Text>
                    </View>
                )}
                ListEmptyComponent={
                    <Text style={{ marginTop: 20 }}>No passengers yet</Text>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 15 },
    title: { fontSize: 22, fontWeight: "bold", marginBottom: 15 },
    card: {
        padding: 15,
        backgroundColor: "#f0f0f0",
        borderRadius: 10,
        marginBottom: 10
    },
    name: { fontSize: 18, fontWeight: "bold" }
});
