import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';

function TopMessage({ message, type, onClose }) {
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(onClose, 2200);
        return () => clearTimeout(timer);
    }, [message, onClose]);

    if (!message) return null;
    return (
        <div className={`top-message top-message-${type}`}>{message}</div>
    );
}

const CreateAdvertisement = () => {
    const navigate = useNavigate();
    const { user } = useUser();

    const [msg, setMsg] = useState('');
    const [msgType, setMsgType] = useState('success');
    const [loading, setLoading] = useState(false);
    const [seriesOptions, setSeriesOptions] = useState([]);
    const [seriesLoading, setSeriesLoading] = useState(true);
    const [seriesError, setSeriesError] = useState('');

    const [form, setForm] = useState({
        seriesId: '',
        info: ''
    });
    const [coverPreview, setCoverPreview] = useState('');
    const [coverFile, setCoverFile] = useState(null);

    const coverInputRef = useRef(null);

    useEffect(() => {
        const fetchSeries = async () => {
            setSeriesLoading(true);
            setSeriesError('');
            try {
                const res = await fetch('http://localhost:7001/series/allWithDetail');
                const data = await res.json();
                if (data.code === 200 && Array.isArray(data.data)) {
                    setSeriesOptions(data.data);
                } else {
                    setSeriesError(data.message || '获取系列列表失败');
                }
            } catch (err) {
                setSeriesError('网络异常，无法获取系列列表');
            } finally {
                setSeriesLoading(false);
            }
        };
        fetchSeries();
    }, []);

    if (!user || user.role !== 'manager') {
        return (
            <div className="fullscreen-gradient-bg" style={{ paddingTop: '120px', minHeight: '100vh' }}>
                <div style={{
                    maxWidth: '600px',
                    margin: '0 auto',
                    background: 'white',
                    borderRadius: '16px',
                    padding: '40px',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.12)',
                    textAlign: 'center'
                }}>
                    <h2 style={{ color: '#692748', marginBottom: '16px' }}>权限不足</h2>
                    <p style={{ color: '#666', marginBottom: '24px' }}>只有管理员可以访问创建广告功能。</p>
                    <button
                        onClick={() => navigate('/mainpage')}
                        style={{
                            padding: '10px 24px',
                            borderRadius: '6px',
                            border: '1px solid #1890ff',
                            background: 'white',
                            color: '#1890ff',
                            cursor: 'pointer'
                        }}
                    >
                        返回首页
                    </button>
                </div>
            </div>
        );
    }

    const resetForm = () => {
        setForm({ seriesId: '', info: '' });
        setCoverPreview('');
        setCoverFile(null);
        if (coverInputRef.current) {
            coverInputRef.current.value = '';
        }
    };

    const handleCoverChange = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setCoverFile(file);
        const reader = new FileReader();
        reader.onload = (ev) => {
            setCoverPreview(ev.target.result || '');
        };
        reader.readAsDataURL(file);
    };

    const uploadCover = async () => {
        if (!coverFile) {
            throw new Error('请上传广告封面');
        }
        // 确保seriesId存在后再上传，避免使用'unknown'
        if (!form.seriesId) {
            throw new Error('请先选择关联的盲盒系列');
        }
        const formData = new FormData();
        formData.append('file', coverFile);
        formData.append('type', 'advertisement');
        formData.append('name', `ad-${form.seriesId}`);
        const uploadRes = await fetch('http://localhost:7001/upload/', {
            method: 'POST',
            body: formData
        });
        if (!uploadRes.ok) {
            const errorData = await uploadRes.json().catch(() => ({}));
            throw new Error(errorData.message || '广告封面上传失败');
        }
        const uploadData = await uploadRes.json();
        if (!uploadData.url) {
            throw new Error(uploadData.message || '上传接口未返回文件地址');
        }
        return uploadData.url;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (loading) return;

        setLoading(true);
        setMsg('');

        try {
            // 验证必填字段
            if (!form.seriesId) {
                throw new Error('请选择关联的盲盒系列');
            }
            if (!form.info.trim()) {
                throw new Error('请输入广告信息');
            }
            if (!coverFile) {
                throw new Error('请上传广告封面');
            }

            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('登录已过期，请重新登录');
            }

            // 先上传封面，确保seriesId已选择
            const coverPath = await uploadCover();

            const payload = {
                seriesId: Number(form.seriesId),
                cover: coverPath,
                info: form.info.trim()
            };

            const res = await fetch('http://localhost:7001/advertisement/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            if (res.status === 401) {
                throw new Error('登录已过期，请重新登录');
            }

            const data = await res.json();
            if (data.code === 200 || data.success || data.id) {
                setMsgType('success');
                setMsg('广告创建成功');
                resetForm();
            } else {
                throw new Error(data.message || '广告创建失败');
            }
        } catch (err) {
            setMsgType('error');
            setMsg(err.message || '广告创建失败');
            console.error('创建广告错误:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <TopMessage message={msg} type={msgType} onClose={() => setMsg('')} />
            <div className="fullscreen-gradient-bg" style={{ padding: '20px', paddingTop: '80px', height: 'auto', overflow: 'auto' }}>
                <div style={{
                    maxWidth: '720px',
                    margin: '0 auto 80px auto',
                    background: 'white',
                    borderRadius: '12px',
                    padding: '36px',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.1)'
                }}>
                    <div style={{ marginBottom: '24px' }}>
                        <button
                            type="button"
                            onClick={() => navigate('/mainpage')}
                            style={{
                                padding: '8px 16px',
                                border: '1px solid #1890ff',
                                borderRadius: '5px',
                                background: 'white',
                                color: '#1890ff',
                                cursor: 'pointer',
                                fontSize: '14px'
                            }}
                        >
                            返回主界面
                        </button>
                    </div>

                    <h1 style={{ textAlign: 'center', marginBottom: '32px', color: '#692748' }}>创建广告</h1>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>关联盲盒系列 *</label>
                            <select
                                className="input-field"
                                value={form.seriesId}
                                onChange={(e) => setForm(prev => ({ ...prev, seriesId: e.target.value }))}
                                disabled={seriesLoading}
                                required
                            >
                                <option value="">请选择系列</option>
                                {seriesOptions.map(series => (
                                    <option key={series.id} value={series.id}>
                                        {series.name}
                                    </option>
                                ))}
                            </select>
                            {seriesError && (
                                <div style={{ color: '#ff4d4f', fontSize: '13px', marginTop: '8px' }}>{seriesError}</div>
                            )}
                        </div>

                        <div className="form-group">
                            <label>广告封面 *</label>
                            <div
                                className="upload-image-box"
                                style={{ width: '240px', height: '140px' }}
                                onClick={() => coverInputRef.current?.click()}
                            >
                                {coverPreview ? (
                                    <img src={coverPreview} alt="广告封面" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <span className="upload-plus">+</span>
                                )}
                                <input
                                    type="file"
                                    accept="image/*"
                                    ref={coverInputRef}
                                    onChange={handleCoverChange}
                                    style={{ display: 'none' }}
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label>广告信息 *</label>
                            <textarea
                                className="input-field"
                                placeholder="请输入广告文案或展示信息"
                                value={form.info}
                                onChange={(e) => setForm(prev => ({ ...prev, info: e.target.value }))}
                                rows="4"
                                style={{ resize: 'vertical' }}
                                required
                            />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '32px' }}>
                            <button
                                type="button"
                                onClick={resetForm}
                                style={{
                                    padding: '10px 28px',
                                    borderRadius: '6px',
                                    border: '1px solid #d9d9d9',
                                    background: 'white',
                                    color: '#666',
                                    cursor: 'pointer',
                                    fontSize: '15px'
                                }}
                            >
                                重置
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                style={{
                                    padding: '10px 36px',
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: loading ? '#bfbfbf' : 'linear-gradient(135deg, #1890ff, #40a9ff)',
                                    color: 'white',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    fontSize: '15px',
                                    fontWeight: 600,
                                    boxShadow: '0 6px 16px rgba(24, 144, 255, 0.25)',
                                    transition: 'all 0.3s ease'
                                }}
                            >
                                {loading ? '提交中...' : '创建广告'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
};

export default CreateAdvertisement;

