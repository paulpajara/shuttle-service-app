import { AntDesign } from '@expo/vector-icons';
import haversine from "haversine-distance";

import React, { useEffect, useState } from 'react';
import { View, Text, Button } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { getSocket } from '../../api/socket';
import { api } from '../../api/axios';
import moment from 'moment';

/**
 * TripDetailScreen – includes:
 * ✔ Shuttle heading
 * ✔ Recenter button
 * ✔ Distance + ETA panel
 * ✔ Driver + Shuttle info panel (TASK 1.4)
 */
export default function TripDetailScreen({ route, navigation }) {
    const { trip } = route.params;
    const [telemetry, setTelemetry] = useState(null);
    const [region, setRegion] = useState(null);

    useEffect(() => {
        const s = getSocket();
        if (s) {
            s.emit('join', { room: `trip:${trip._id}` });

            s.on('shuttle:update', (data) => {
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
            if (s2) s2.off('shuttle:update');
        };
    }, []);

    const stops = trip.route?.stops || [];
    const coords = stops.map(s => ({ latitude: s.lat, longitude: s.lng }));

    async function bookRide() {
        try {
            const payload = {
                tripScheduleId: trip._id,
                pickupStop: stops[0]?.name,
                dropoffStop: stops.slice(-1)[0]?.name
            };

            const res = await api.post('/rides', payload);

            navigation.navigate("RideStatus", {
                rideId: res.data.ride._id
            });

        } catch (err) {
            alert('Booking failed: ' + (err.response?.data?.error || err.message));
        }
    }

    return (
        <View style={{ flex: 1 }}>

            {region ? (
                <>
                    {/* MAP */}
                    <MapView style={{ flex: 1 }} initialRegion={region} region={region}>
                        {coords.length > 0 && (
                            <Polyline coordinates={coords} strokeWidth={4} strokeColor="blue" />
                        )}

                        {/* Shuttle marker */}
                        {telemetry?.location && (
                            <Marker
                                coordinate={{
                                    latitude: telemetry.location.lat,
                                    longitude: telemetry.location.lng,
                                }}
                                rotation={telemetry.heading || 0}
                                anchor={{ x: 0.5, y: 0.5 }}
                            >
                                <AntDesign name="car" size={32} color="blue" />
                            </Marker>
                        )}

                        {/* Stop markers */}
                        {stops.map((s, idx) => (
                            <Marker
                                key={idx}
                                coordinate={{ latitude: s.lat, longitude: s.lng }}
                                title={s.name}
                            >
                                <AntDesign name="enviroment" size={24} color="red" />
                            </Marker>
                        ))}
                    </MapView>

                    {/* ====================== */}
                    {/* DRIVER + SHUTTLE INFO  */}
                    {/* ====================== */}
                    <View style={{
                        position: "absolute",
                        top: 20,
                        right: 20,
                        backgroundColor: "white",
                        padding: 12,
                        borderRadius: 12,
                        width: 180,
                        elevation: 5
                    }}>
                        <Text style={{ fontWeight: "bold", fontSize: 16 }}>
                            Driver:
                        </Text>
                        <Text>{trip.driver?.name || "Unknown"}</Text>

                        <Text style={{ marginTop: 8, fontWeight: "bold" }}>
                            Shuttle:
                        </Text>
                        <Text>{trip.shuttle?.identifier || trip.shuttle?.busId || "N/A"}</Text>

                        <Text style={{ marginTop: 8, fontWeight: "bold" }}>
                            Passengers:
                        </Text>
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

                    {/* DISTANCE + ETA PANEL */}
                    <View style={{
                        position: "absolute",
                        top: 20,
                        left: 20,
                        padding: 10,
                        backgroundColor: "white",
                        borderRadius: 10,
                        elevation: 5
                    }}>
                        <Text style={{ fontWeight: "bold" }}>
                            Distance to next stop:{" "}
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
                    <Text style={{ fontWeight: 'bold' }}>{trip.route?.name}</Text>
                    <Text>Departure: {moment(trip.departureTime).format('MMM D, HH:mm')}</Text>
                    <Text>Arrival: {moment(trip.arrivalTime).format('MMM D, HH:mm')}</Text>
                </View>
            )}

            {/* BOOK RIDE BUTTON */}
            <View style={{ position: 'absolute', bottom: 12, left: 12, right: 12 }}>
                <Button title='Book sample ride' onPress={bookRide} />
            </View>
        </View>
    );
}
