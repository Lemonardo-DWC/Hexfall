// Profile page
import { useState, useEffect } from 'react';
import { useUser } from '@/context/UserContext.jsx';
import {getMyProfile, updateMyProfile, uploadAvatar, deleteAvatar} from '@/api/profile.mjs';
import { getUserStats } from '@/api/views.mjs';
import '@/styles/profile.css';
import { useNotifier } from '@/context/NotifierContext.jsx';
import { bindWithOauthDiscord } from '@/api/auth.mjs';
import { downloadStatCard } from '@/util/statCard.mjs';

// Display N/A for unavailable stat
function displayStat(value) {
    if (value === null) {
        return "N/A";
    }

    return value;
}

// Prepare player stat
function getStatsList(stats) {
    return [
        ["Games Played", stats.career_games_played],
        ["Attacks Landed", stats.career_attacks_landed],
        ["Attacks Received", stats.career_attacks_received],
        ["First Place Finishes", stats.top_1_finishes],
        ["Top 50 Finishes", stats.top_50_finishes],
        ["Top 150 Finishes", stats.top_150_finishes],
        ["Top 500 Finishes", stats.top_500_finishes],
        ["Average Weekly Score", stats.average_weekly_score],
        ["Highest Weekly Score", stats.highest_weekly_score],
        ["Lowest Weekly Score", stats.lowest_weekly_score],
        ["Percentile", stats.percentile]
    ];
}

// Highlight important stat
function getStatClass(name) {
    if (name === "First Place Finishes") {
        return "stat-value stat-gold";
    }

    if (name === "Attacks Landed") {
        return "stat-value stat-green";
    }

    if (name === "Attacks Received") {
        return "stat-value stat-red";
    }

    return "stat-value";
}

export default function Profile({ setCurrentPage }) {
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

    // Remove the profile picture
    async function removeAvatar() {
        if (saving === true) {
            return;
        }

        setSaving(true);

        try {
            const data = await deleteAvatar();

            setProfile(data);
            setAvatarVersion(Date.now());
            notifier.notifyMessage("Avatar removed.");
        } catch (err) {
            notifier.notifyError(err.message);
        } finally {
            setSaving(false);
        }
    }

    function exportStats() {
        // ai-assisted
        if (stats === null) {
            return;
        }

        let csv = "Statistic,Value\n";

        for (const stat of getStatsList(stats)) {
            csv += stat[0] + "," + displayStat(stat[1]) + "\n";
        }

        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "hexfall-stats.csv";
        link.click();

        URL.revokeObjectURL(url);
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

        <div id="profile-layout">

            {/* Left column */}
            <div id="profile-left">

                {/* Basic profile information */}
                <section id="profile-info">
                    <div id="profile-summary">

                        <div id="avatar-column">
                            <label htmlFor="avatar-input" id="avatar-label">
                                {profile.avatar_url !== null && (
                                    <img
                                    id="profile-avatar"
                                    src={profile.avatar_url + "?v=" + avatarVersion}
                                    alt="Profile avatar"
                                    />
                                )}

                                {profile.avatar_url === null && (
                                    <img
                                    id="profile-avatar"
                                    src="/images/default-avatar.png"
                                    alt="Default profile avatar"
                                    />
                                )}

                                <span id="avatar-edit" title="Change avatar">✎</span>
                            </label>

                            <input id="avatar-input" key={avatarVersion} type="file" accept="image/png,image/jpeg,image/webp" onChange={selectAvatar} disabled={saving}/>

                            {/* only shown when not using the default avatar */}
                            {profile.avatar_url !== null && (
                                <button type="button" id="avatar-remove" onClick={removeAvatar} disabled={saving}>Remove</button>
                            )}
                        </div>

                        <div id="profile-details">
                            <h3>{profile.username}</h3>
                            <p id="profile-status-line">{profile.status || "No status yet"}</p>
                            <p id="member-since">Member since: {new Date(profile.created_at).toLocaleDateString()}</p>
                        </div>
                    </div>

                </section>

                {/* Edit profile information */}
                <section id="profile-about">
                    <h3>About Me</h3>

                    <form onSubmit={saveProfile}>
                        <label htmlFor="profile-status">Status</label>
                        <input
                            id="profile-status"
                            type="text"
                            value={status}
                            maxLength={100}
                            disabled={saving}
                            onChange={event => {
                                setStatus(event.target.value);
                            }}
                        />

                        <label htmlFor="profile-bio">Bio</label>
                        <textarea
                            id="profile-bio"
                            value={aboutMe}
                            maxLength={500}
                            rows={8}
                            disabled={saving}
                            onChange={event => {
                                setAboutMe(event.target.value);
                            }}
                        />

                        <button type="submit" disabled={saving}>Save Changes</button>
                    </form>
                </section>

                {saving && <p>Saving changes...</p>}
            </div>

            {/* Right column */}
            <div id="profile-right">
                {/* Profile actions */}
                <div id="profile-actions">
                    {user.currentUser && user.discordLinked === false && (<button id="discord-bind-button" onClick={bindWithOauthDiscord}>Link Discord</button>)}
                    <button onClick={exportStats} disabled={stats === null}>Export Stats</button>
                    <button onClick={() => downloadStatCard(profile, stats)} disabled={stats === null}>Download Stat Card</button>
                    <button onClick={() => setCurrentPage('history')}>Result History</button>
                </div>
                
                {/* Player statistics */}
                <section id="profile-stats">
                    <h3>Career Statistics</h3>
                    {statsError !== "" && <p>{statsError}</p>}
                    {stats !== null && (
                        <div id="stats-content">
                        {getStatsList(stats).map(stat => (
                            <div className="stat-card" key={stat[0]}>
                                <p className="stat-label">{stat[0]}</p>
                                <p className={getStatClass(stat[0])}>{displayStat(stat[1])}</p>
                            </div>
                        ))}
                        </div>
                    )}
                </section>
            </div>

        </div>
    </section>
);}
