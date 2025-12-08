import { AntDesign } from '@expo/vector-icons';
import haversine from "haversine-distance";

import React, { useEffect, useState } from 'react';
import { View, Text, Button } from 'react-native';
import { MapView, Marker, Polyline } from 'react-native-web-maps';
import { getSocket } from '../../api/socket';
import { api } from '../../api/axios';
import moment from 'moment';

export default function TripDetailScreen({ route, navigation }) {
    const { trip } = route.params;
    const [telemetry, setTelemetry] = useState(null);
    const [region, setRegion] = useState(null);

    /** SOCKET LISTENERS */
    useEffect(() => {
        const socket = getSocket();

        if (socket) {
            socket.emit("join", { room: `trip:${trip._id}` });

            socket.on("shuttle:update", (data) => {
                setTelemetry(data);

                if (data?.location) {
                    setRegion({
                        latitude: data.location.lat,
                        longitude: data.location.lng,
                        latitudeDelta: 0.01,
                        longitudeDelta: 0.01
                    });
                }
            });
        }

        return () => {
            const s2 = getSocket();
            if (s2) s2.off("shuttle:update");
        };
    }, []);

    /** ROUTE COORDINATES */
    const stops = trip.route?.stops || [];
    const coords = stops.map(s => ({ latitude: s.lat, longitude: s.lng }));

    /** BOOK RIDE */
    async function bookRide() {
        try {
            const payload = {
                tripScheduleId: trip._id,
                pickupStop: stops[0]?.name,
                dropoffStop: stops[stops.length - 1]?.name
            };

            const res = await api.post("/rides", payload);

            navigation.navigate("RideStatus", {
                rideId: res.data.ride._id
            });

        } catch (err) {
            alert("Booking failed: " + (err.response?.data?.error || err.message));
        }
    }

    return (
        <View style={{ flex: 1 }}>

            {region ? (
                <>
                    {/* ================= */}
                    {/* MAP (WEB COMPAT) */}
                    {/* ================= */}
                    <MapView
                        style={{ width: "100%", height: "100%" }}
                        initialRegion={region}
                        region={region}
                    >

                        {/* Route Line */}
                        {coords.length > 0 && (
                            <Polyline
                                coordinates={coords}
                                strokeColor="blue"
                                strokeWidth={4}
                            />
                        )}

                        {/* Shuttle Marker */}
                        {telemetry?.location && (
                            <Marker
                                latitude={telemetry.location.lat}
                                longitude={telemetry.location.lng}
                            >
                                <div style={{
                                    transform: `rotate(${telemetry.heading || 0}deg)`
                                }}>
                                    <AntDesign name="car" size={32} color="blue" />
                                </div>
                            </Marker>
                        )}

                        {/* Stop Markers */}
                        {stops.map((s, idx) => (
                            <Marker
                                key={idx}
                                latitude={s.lat}
                                longitude={s.lng}
                            >
                                <AntDesign name="enviroment" size={22} color="red" />
                            </Marker>
                        ))}
                    </MapView>

                    {/* ===================== */}
                    {/* DRIVER / SHUTTLE INFO */}
                    {/* ===================== */}
                    <View style={{
                        position: "absolute",
                        top: 20,
                        right: 20,
                        backgroundColor: "white",
                        padding: 12,
                        borderRadius: 12,
                        width: 200,
                        boxShadow: "0 2px 6px rgba(0,0,0,0.2)"
                    }}>
                        <Text style={{ fontWeight: "bold", fontSize: 16 }}>Driver:</Text>
                        <Text>{trip.driver?.name ?? "Unknown"}</Text>

                        <Text style={{ marginTop: 8, fontWeight: "bold" }}>Shuttle:</Text>
                        <Text>{trip.shuttle?.identifier ?? "shuttle-01"}</Text>

                        <Text style={{ marginTop: 8, fontWeight: "bold" }}>Passengers:</Text>
                        <Text>{telemetry?.passengerCount ?? "…"}</Text>
                    </View>

                    {/* RECENTER BUTTON */}
                    <View style={{ position: "absolute", bottom: 120, right: 20 }}>
                        <AntDesign
                            name="retweet"
                            size={40}
                            color="black"
                            onPress={() => {
                                if (telemetry?.location) {
                                    setRegion({
                                        latitude: telemetry.location.lat,
                                        longitude: telemetry.location.lng,
                                        latitudeDelta: 0.01,
                                        longitudeDelta: 0.01
                                    });
                                }
                            }}
                        />
                    </View>

                    {/* DISTANCE + ETA DISPLAY */}
                    <View style={{
                        position: "absolute",
                        top: 20,
                        left: 20,
                        backgroundColor: "white",
                        padding: 10,
                        borderRadius: 10,
                        boxShadow: "0 2px 6px rgba(0,0,0,0.2)"
                    }}>
                        <Text style={{ fontWeight: "bold" }}>
                            Distance to first stop:{" "}
                            {telemetry?.location
                                ? (haversine(
                                { lat: telemetry.location.lat, lon: telemetry.location.lng },
                                { lat: stops[0].lat, lon: stops[0].lng }
                            ) / 1000).toFixed(2) + " km"
                                : "…"}
                        </Text>

                        <Text>
                            ETA:{" "}
                            {telemetry?.eta
                                ? Math.round(telemetry.eta / 60) + " min"
                                : "…"}
                        </Text>
                    </View>
                </>
            ) : (
                <View style={{ padding: 12 }}>
                    <Text style={{ fontWeight: "bold" }}>{trip.route?.name}</Text>
                    <Text>Departure: {moment(trip.departureTime).format("MMM D, HH:mm")}</Text>
                    <Text>Arrival: {moment(trip.arrivalTime).format("MMM D, HH:mm")}</Text>
                </View>
            )}

            {/* BOOK BUTTON */}
            <View style={{ position: "absolute", bottom: 20, left: 20, right: 20 }}>
                <Button title="Book Ride" onPress={bookRide} />
            </View>

        </View>
    );
}
