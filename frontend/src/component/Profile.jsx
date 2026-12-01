// Profile page
import { useState, useEffect } from 'react';
import { useUser } from '@/context/UserContext.jsx';
import {getMyProfile, updateMyProfile, uploadAvatar, deleteAvatar} from '@/api/profile.mjs';
import { getUserStats } from '@/api/views.mjs';
import '@/styles/profile.css';
import { useNotifier } from '@/context/NotifierContext.jsx';

// Display N/A for unavailable statistics
function displayStat(value) {
    if (value === null) {
        return "N/A";
    }

    return value;
}

export default function Profile() {
    // Current user
    const user = useUser();
    const currentUser = user.currentUser;

    // Profile data
    const [profile, setProfile] = useState(null);
    const [stats, setStats] = useState(null);

    // Editable fields
    const [status, setStatus] = useState("");
    const [aboutMe, setAboutMe] = useState("");

    // Avatar
    const [avatarVersion, setAvatarVersion] = useState(0);

    // Request state
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [statsError, setStatsError] = useState("");

    // Notification system
    const notifier = useNotifier();

    // Load profile and statistics
    useEffect(() => {
        let ignore = false;

        async function loadProfile() {
            setProfile(null);
            setStats(null);
            setStatus("");
            setAboutMe("");
            setError("");
            setStatsError("");

            if (currentUser === null) {
                setLoading(false);
                return;
            }

            setLoading(true);

            try {
                const data = await getMyProfile();

                if (ignore === true){
                    return;
                }

                setProfile(data);

                if (data.status !== null){
                    setStatus(data.status);
                }

                if (data.about_me !== null){
                    setAboutMe(data.about_me);
                }

                // Load player statistics
                try {
                    const statsData = await getUserStats(data.id);

                    if (ignore === false) {
                        setStats(statsData);
                    }

                } catch (err) {
                    if (ignore === false) {
                        setStatsError(err.message);
                    }
                }

            } catch (err) {
                if (ignore === false){
                    setError(err.message);
                }

            } finally {
                if (ignore === false){
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => {
            ignore = true;
        };

    }, [currentUser]);

    // Save profile changes
    async function saveProfile(event) {
        event.preventDefault();

        if (saving === true || currentUser === null) {
            return;
        }

        setSaving(true);

        const changes = {status: status, about_me: aboutMe};

        try {
            const data = await updateMyProfile(changes);
            setProfile(data);
            notifier.notifyMessage("Profile updated successfully!");
        } catch (err) {
            notifier.notifyError(err.message);
        } finally {
            setSaving(false);
        }
    }

    // Select an avatar / profile picture
    async function selectAvatar(event) {
        const file = event.target.files[0];

        if (file === undefined || saving === true) {
            return;
        }

        if (file.type !== "image/png" && file.type !== "image/jpeg" && file.type !== "image/webp") {
            notifier.notifyError("Please select a PNG, JPEG or WebP image.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            notifier.notifyError("Avatar must not exceed 5 MB.");
            return;
        }

        setSaving(true);

        try {
            const data = await uploadAvatar(file);

            setProfile(data);
            setAvatarVersion(Date.now());
            notifier.notifyMessage("Avatar uploaded successfully!");
        } catch (err) {
            notifier.notifyError(err.message);
        } finally {
            setSaving(false);
        }
    }   

    // Remove the current avatar
    async function removeAvatar() {
        if (saving === true || currentUser === null) {
            return;
        }

        setSaving(true);

        try {
            const data = await deleteAvatar();

            setProfile(data);
            setAvatarVersion(Date.now());
            notifier.notifyMessage("Avatar removed successfully!");
        } catch (err) {
            notifier.notifyError(err.message);
        } finally {
            setSaving(false);
        }
    }

    // Login required
    if (currentUser === null) {
        return (
            <section id="profile">
                <h2>Profile</h2>
                <p>Please log in to view your profile.</p>
            </section>
        );
    }

    // Loading state
    if (loading === true) {
        return (
            <section id="profile">
                <h2>Profile</h2>
                <p>Loading profile...</p>
            </section>
        );
    }

    // Error state
    if (error !== "" || profile === null) {
        return (
            <section id="profile">
                <h2>Profile</h2>
                <p>{error}</p>
            </section>
        );
    }

    return (
        <section id="profile">
            <h2>Profile</h2>

            {/* Basic profile information */}
            <section id="profile-info">
            <label htmlFor="avatar-input" id="avatar-label">
            {profile.avatar_url !== null && (<img id="profile-avatar" src={profile.avatar_url + "?v=" + avatarVersion}
                alt="Profile avatar"/>)}

            {profile.avatar_url === null && (<img id="profile-avatar" src="/images/default-avatar.png"
                alt="Default profile avatar"/>)}
            </label>

            <input id="avatar-input" key={avatarVersion} type="file" accept="image/png,image/jpeg,image/webp" 
            onChange={selectAvatar} disabled={saving}/>

            <h3>{profile.username}</h3>
            <p>Member since: {new Date(profile.created_at).toLocaleDateString()}</p>
            <p>Click your avatar to change it.</p>

            <div id="avatar-controls">
                <button onClick={removeAvatar} disabled={profile.avatar_url === null || saving === true}>Remove Avatar</button>
            </div>
            </section>

            {/* Edit profile information */}
            <section id="profile-about">
                <h3>About Me</h3>

                <form onSubmit={saveProfile}>
                    <label htmlFor="profile-status">Status</label>
                    <input id="profile-status" type="text" value={status} maxLength={100} disabled={saving} 
                    onChange={event => {
                            setStatus(event.target.value);
                        }}
                    />

                    <label htmlFor="profile-bio">Bio</label>
                    <textarea
                        id="profile-bio"
                        value={aboutMe}
                        maxLength={500}
                        rows={5}
                        disabled={saving}
                        onChange={event => {
                            setAboutMe(event.target.value);
                        }}
                    />

                    <button type="submit" disabled={saving}>Save Changes</button>
                </form>
            </section>

            {saving && <p>Saving changes...</p>}

            {/* Player statistics */}
            <section id="profile-stats">
                <h3>Player Stats</h3>

                {statsError !== "" && (<p>{statsError}</p>)}
                {stats !== null && (
                    <div>
                        <p>Games Played: {stats.career_games_played}</p>
                        <p>Attacks Landed: {stats.career_attacks_landed}</p>
                        <p>Attacks Received: {stats.career_attacks_received}</p>
                        <p>First Place Finishes: {stats.top_1_finishes}</p>
                        <p>Top 50 Finishes: {stats.top_50_finishes}</p>
                        <p>Top 150 Finishes: {stats.top_150_finishes}</p>
                        <p>Top 500 Finishes: {stats.top_500_finishes}</p>
                        <p>Average Weekly Score: {displayStat(stats.average_weekly_score)}</p>
                        <p>Highest Weekly Score: {displayStat(stats.highest_weekly_score)}</p>
                        <p>Lowest Weekly Score: {displayStat(stats.lowest_weekly_score)}</p>
                        <p>Percentile: {displayStat(stats.percentile)}</p>
                    </div>
                )}
            </section>
        </section>
    );
}
