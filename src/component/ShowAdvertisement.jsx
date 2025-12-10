import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ShowAdvertisement = () => {
    const [advertisements, setAdvertisements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentIndex, setCurrentIndex] = useState(0); // 当前显示的广告索引
    const navigate = useNavigate();

    useEffect(() => {
        const fetchAdvertisements = async () => {
            setLoading(true);
            setError('');
            const allAds = [];

            try {
                // 调用后端接口获取已上架的广告（无需权限，后端已过滤）
                // GET /advertisement/listed
                const res = await fetch('http://localhost:7001/advertisement/listed');
                if (!res.ok) {
                    throw new Error(`HTTP error! status: ${res.status}`);
                }
                const data = await res.json();

                if (data.code === 200 && Array.isArray(data.data)) {
                    // 后端已经返回了已上架的广告，直接使用
                    allAds.push(...data.data);
                } else {
                    console.warn('获取广告列表失败:', data.message || '未知错误');
                }
            } catch (err) {
                // 如果接口调用失败，静默处理
                console.log('广告接口调用失败:', err.message);
            }

            setAdvertisements(allAds);
            setLoading(false);
        };

        fetchAdvertisements();
    }, []);

    // 每3秒切换
    useEffect(() => {
        if (advertisements.length <= 1) return; // 多个广告触发

        const interval = setInterval(() => {
            setCurrentIndex((prevIndex) => (prevIndex + 1) % advertisements.length);
        }, 3000); // 3秒切换一次

        return () => clearInterval(interval);
    }, [advertisements.length]);

    const handleAdClick = (advertisement) => {
        if (advertisement.seriesId) {
            navigate(`/series/${advertisement.seriesId}`);
        }
    };

    const handleDotClick = (index) => {
        setCurrentIndex(index);
    };

    // 如果没有广告，不显示
    if (loading) {
        return null;
    }

    if (advertisements.length === 0) {
        return null;
    }

    const currentAd = advertisements[currentIndex];
    const imageUrl = currentAd?.cover ? `http://localhost:7001/${currentAd.cover}` : '';

    return (
        <>
            <style>{`
                @keyframes float {
                    0%, 100% { transform: translateY(0px) rotate(-5deg); }
                    50% { transform: translateY(-8px) rotate(-5deg); }
                }
                @keyframes floatReverse {
                    0%, 100% { transform: translateY(0px) rotate(5deg); }
                    50% { transform: translateY(-8px) rotate(5deg); }
                }
            `}</style>
            <div style={{
                marginBottom: '32px',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
            }}>
                {/* 广告容器（包含两侧文字） */}
                <div style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '24px',
                    position: 'relative'
                }}>
                    {/* 近期 */}
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '80px'
                    }}>
                        <div style={{
                            fontSize: '42px',
                            fontWeight: 'bold',
                            background: 'linear-gradient(135deg, #ff69b4, #ff1493)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                            textShadow: '0 2px 8px rgba(255, 105, 180, 0.3)',
                            animation: 'float 3s ease-in-out infinite',
                            cursor: 'default',
                            userSelect: 'none',
                            letterSpacing: '2px'
                        }}>
                            近期
                        </div>
                    </div>

                    {/* 广告容器 */}
                    <div style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '400px' // 与广告卡片宽度一致
                    }}>
                        {/* 广告卡片容器 */}
                        <div
                            key={currentAd?.id || currentIndex}
                            onClick={() => handleAdClick(currentAd)}
                            style={{
                                // ========== 大小设置 ==========
                                width: '400px',
                                height: '250px',
                                // ====================================
                                borderRadius: '12px',
                                overflow: 'hidden',
                                cursor: 'pointer',
                                position: 'relative',
                                background: '#f5f5f5',
                                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                                transition: 'opacity 0.5s ease-in-out',
                                opacity: 1
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-4px)';
                                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.15)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
                            }}
                        >
                            {imageUrl ? (
                                <img
                                    src={imageUrl}
                                    alt={currentAd?.info || '广告'}
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover'
                                    }}
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                        e.target.parentElement.style.background = 'linear-gradient(135deg, #1890ff, #40a9ff)';
                                    }}
                                />
                            ) : (
                                <div style={{
                                    width: '100%',
                                    height: '100%',
                                    background: 'linear-gradient(135deg, #1890ff, #40a9ff)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                    fontSize: '16px',
                                    fontWeight: 500
                                }}>
                                    广告
                                </div>
                            )}
                            {currentAd?.info && (
                                <div style={{
                                    position: 'absolute',
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                    // 渐变的白色背景，底部保持不透明白色，确保文字清晰可见
                                    background: 'linear-gradient(to top, rgba(255,255,255,1) 0%, rgba(255,255,255,1) 40%, rgba(255,255,255,0.9) 55%, rgba(255,255,255,0.7) 70%, rgba(255,255,255,0.4) 85%, transparent 100%)',
                                    padding: '16px 20px 12px', // 左右padding增加到20px，避免文字显得拥挤
                                    minHeight: '45px', // 确保背景区域足够高
                                    display: 'flex',
                                    alignItems: 'flex-end', // 文字对齐到底部（白色不透明区域）
                                    color: '#333', // 深色文字，在白色背景上清晰可见
                                    fontSize: '14px',
                                    lineHeight: '1.4',
                                    // 单行显示，超出部分显示省略号
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                }}>
                                    {currentAd.info && currentAd.info.length > 30 ? currentAd.info.substring(0, 30) + '...' : currentAd.info}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* 右侧文字 - 热卖 */}
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '80px'
                    }}>
                        <div style={{
                            fontSize: '42px', // 放大字体
                            fontWeight: 'bold',
                            background: 'linear-gradient(135deg, #ff6b6b, #ee5a6f)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                            textShadow: '0 2px 8px rgba(255, 107, 107, 0.3)',
                            animation: 'floatReverse 3s ease-in-out infinite',
                            cursor: 'default',
                            userSelect: 'none',
                            letterSpacing: '2px'
                        }}>
                            热卖
                        </div>
                    </div>
                </div>

                {/* 圆点指示器 */}
                {advertisements.length > 1 && (
                    <div style={{
                        display: 'flex',
                        gap: '8px',
                        marginTop: '16px',
                        justifyContent: 'center',
                        alignItems: 'center'
                    }}>
                        {advertisements.map((_, index) => (
                            <button
                                key={index}
                                onClick={() => handleDotClick(index)}
                                style={{
                                    width: '8px',
                                    height: '8px',
                                    borderRadius: '50%',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: 0,
                                    // 当前显示的广告：低透明度（更明显）
                                    // 未显示的广告：高透明度（更透明）
                                    backgroundColor: index === currentIndex
                                        ? 'rgba(255, 105, 180, 0.8)' // 粉色，低透明度（正在显示）
                                        : 'rgba(255, 105, 180, 0.3)', // 粉色，高透明度（未显示）
                                    transition: 'all 0.3s ease',
                                    outline: 'none'
                                }}
                                onMouseEnter={(e) => {
                                    if (index !== currentIndex) {
                                        e.target.style.backgroundColor = 'rgba(255, 105, 180, 0.5)';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (index !== currentIndex) {
                                        e.target.style.backgroundColor = 'rgba(255, 105, 180, 0.3)';
                                    }
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>
        </>
    );
};

export default ShowAdvertisement;

