export const calculateSuperpowerLevel = (assessments) => {
    if (!assessments || assessments.length === 0) return null;
    
    // Calculate average score
    const totalScore = assessments.reduce((sum, current) => sum + Number(current.score || 0), 0);
    const averageScore = totalScore / assessments.length;

    // Logic: Bronze (0-60%), Silver (60-80%), Gold (80%+)
    if (averageScore >= 80) return 'Gold';
    if (averageScore >= 60) return 'Silver';
    return 'Bronze';
};