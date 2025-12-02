import React, { useEffect, useState } from "react";
import { View, FlatList, Button, Text, TouchableOpacity } from "react-native";
import { api } from "../../api/axios";
import TripItem from "../../components/TripItem";
import DateTimePicker from "@react-native-community/datetimepicker";

export default function TripsListScreen({ navigation }) {
    const [trips, setTrips] = useState([]);
    const [filteredTrips, setFilteredTrips] = useState([]);
    const [loading, setLoading] = useState(false);

    // FILTER STATES
    const [showFilter, setShowFilter] = useState(false);

    const [sortMode, setSortMode] = useState(null); // "early" | "late"
    const [startTime, setStartTime] = useState(null);
    const [endTime, setEndTime] = useState(null);

    const [showStartPicker, setShowStartPicker] = useState(false);
    const [showEndPicker, setShowEndPicker] = useState(false);

    // Campus Zones
    const campusZones = ["Main Gate", "Library", "Dorms", "North Gate"];
    const [selectedZone, setSelectedZone] = useState(null);

    // FETCH TRIPS
    const fetchTrips = async () => {
        setLoading(true);
        try {
            const res = await api.get("/trips");
            setTrips(res.data.trips || []);
            setFilteredTrips(res.data.trips || []);
        } catch (err) {
            alert("Failed to load trips");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTrips();
    }, []);

    // APPLY FILTERS
    const applyFilters = () => {
        let data = [...trips];

        // TIME RANGE FILTER
        if (startTime && endTime) {
            data = data.filter((t) => {
                const dep = new Date(t.departureTime).getTime();
                return dep >= startTime.getTime() && dep <= endTime.getTime();
            });
        }

        // SORTING
        if (sortMode === "early") {
            data.sort(
                (a, b) =>
                    new Date(a.departureTime) - new Date(b.departureTime)
            );
        } else if (sortMode === "late") {
            data.sort(
                (a, b) =>
                    new Date(b.departureTime) - new Date(a.departureTime)
            );
        }

        // CAMPUS ZONE FILTER (optional)
        if (selectedZone) {
            data = data.filter((t) =>
                t.route?.name.toLowerCase().includes(selectedZone.toLowerCase())
            );
        }

        setFilteredTrips(data);
    };

    // RESET FILTERS
    const clearFilters = () => {
        setSortMode(null);
        setStartTime(null);
        setEndTime(null);
        setSelectedZone(null);
        setFilteredTrips(trips);
    };

    return (
        <View style={{ flex: 1, padding: 12 }}>
            <Button title="Refresh" onPress={fetchTrips} />
            <View style={{ marginVertical: 10 }}>
                <Button
                    title={showFilter ? "Hide Filters" : "Show Filters"}
                    onPress={() => setShowFilter(!showFilter)}
                />
            </View>

            {/* --- FILTER PANEL --- */}
            {showFilter && (
                <View
                    style={{
                        backgroundColor: "#fff",
                        padding: 15,
                        borderRadius: 10,
                        marginBottom: 10,
                    }}
                >
                    {/* SORTING */}
                    <Text style={{ fontWeight: "bold", marginBottom: 10 }}>
                        Sort By
                    </Text>
                    <Button
                        title="Earliest First"
                        onPress={() => setSortMode("early")}
                    />
                    <View style={{ height: 5 }} />
                    <Button
                        title="Latest First"
                        onPress={() => setSortMode("late")}
                    />

                    {/* TIME RANGE */}
                    <Text
                        style={{
                            fontWeight: "bold",
                            marginTop: 20,
                            marginBottom: 10,
                        }}
                    >
                        Filter by Departure Time
                    </Text>

                    <Button
                        title={
                            startTime
                                ? `Start: ${startTime.toLocaleTimeString()}`
                                : "Select Start Time"
                        }
                        onPress={() => setShowStartPicker(true)}
                    />

                    {showStartPicker && (
                        <DateTimePicker
                            mode="time"
                            value={startTime || new Date()}
                            onChange={(e, selected) => {
                                setShowStartPicker(false);
                                if (selected) setStartTime(selected);
                            }}
                        />
                    )}

                    <View style={{ height: 5 }} />

                    <Button
                        title={
                            endTime
                                ? `End: ${endTime.toLocaleTimeString()}`
                                : "Select End Time"
                        }
                        onPress={() => setShowEndPicker(true)}
                    />

                    {showEndPicker && (
                        <DateTimePicker
                            mode="time"
                            value={endTime || new Date()}
                            onChange={(e, selected) => {
                                setShowEndPicker(false);
                                if (selected) setEndTime(selected);
                            }}
                        />
                    )}

                    {/* CAMPUS ZONES */}
                    <Text
                        style={{
                            fontWeight: "bold",
                            marginTop: 20,
                            marginBottom: 10,
                        }}
                    >
                        Filter by Campus Zone
                    </Text>

                    {campusZones.map((zone, idx) => (
                        <Button
                            key={idx}
                            title={zone}
                            onPress={() => setSelectedZone(zone)}
                        />
                    ))}

                    {/* APPLY / CLEAR */}
                    <View style={{ marginTop: 20 }}>
                        <Button title="Apply Filters" onPress={applyFilters} />
                        <View style={{ height: 10 }} />
                        <Button title="Clear Filters" onPress={clearFilters} />
                    </View>
                </View>
            )}

            {/* TRIP LIST */}
            <FlatList
                data={filteredTrips}
                keyExtractor={(i) => i._id}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        onPress={() =>
                            navigation.navigate("TripDetail", { trip: item })
                        }
                    >
                        <TripItem trip={item} />
                    </TouchableOpacity>
                )}
                ListEmptyComponent={() => (
                    <Text>{loading ? "Loading..." : "No trips found"}</Text>
                )}
            />

            <View style={{ height: 12 }} />
            <Button
                title="Ride History"
                onPress={() => navigation.navigate("RideHistory")}
            />
        </View>
    );
}
