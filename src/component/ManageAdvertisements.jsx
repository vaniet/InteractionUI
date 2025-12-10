import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import './ManageOrders.css';

function TopMessage({ message, type, onClose }) {
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(onClose, 3000);
        return () => clearTimeout(timer);
    }, [message, onClose]);

    if (!message) return null;
    return (
        <div className={`top-message top-message-${type}`}>{message}</div>
    );
}

const ManageAdvertisements = () => {
    const { user } = useUser();
    const navigate = useNavigate();

    const [ads, setAds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState('');
    const [msgType, setMsgType] = useState('success');
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({ info: '', seriesId: '' });
    const [coverPreview, setCoverPreview] = useState('');
    const [coverFile, setCoverFile] = useState(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmMessage, setConfirmMessage] = useState('');

    const fileInputRef = useRef(null);

    const token = useMemo(() => localStorage.getItem('token'), []);

    useEffect(() => {
        if (!user || user.role !== 'manager') return;
        fetchAdvertisements();
    }, [user]);

    const fetchAdvertisements = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await fetch('http://localhost:7001/advertisement/all', {
                headers: {
                    'Authorization': `Bearer ${token || ''}`,
                    'Content-Type': 'application/json'
                }
            });
            if (res.status === 401) {
                setError('登录已过期，请重新登录');
                return;
            }
            const data = await res.json();
            if (data.code === 200 && Array.isArray(data.data)) {
                setAds(data.data);
            } else {
                setError(data.message || '获取广告列表失败');
            }
        } catch (err) {
            setError('网络异常，无法获取广告列表');
        } finally {
            setLoading(false);
        }
    };

    const startEditing = (advertisement) => {
        setEditingId(advertisement.id);
        setEditForm({
            info: advertisement.info || '',
            seriesId: advertisement.seriesId ? String(advertisement.seriesId) : ''
        });
        setCoverPreview(advertisement.cover ? `http://localhost:7001/${advertisement.cover}` : '');
        setCoverFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditForm({ info: '', seriesId: '' });
        setCoverPreview('');
        setCoverFile(null);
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


    const submitEdit = async () => {
        if (!editingId) return;
        if (!editForm.info.trim()) {
            setMsgType('error');
            setMsg('广告信息不能为空');
            return;
        }
        if (!editForm.seriesId) {
            setMsgType('error');
            setMsg('请选择关联系列');
            return;
        }
        try {
            setMsg('');
            // 创建FormData，包含文件和其他字段
            const formData = new FormData();
            formData.append('info', editForm.info.trim());
            formData.append('seriesId', editForm.seriesId);
            if (coverFile) {
                formData.append('cover', coverFile);
            }

            const res = await fetch(`http://localhost:7001/advertisement/update/${editingId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token || ''}`
                },
                body: formData
            });
            if (res.status === 401) {
                throw new Error('登录已过期，请重新登录');
            }
            const data = await res.json();
            if (data.code === 200 || data.success) {
                setMsgType('success');
                setMsg('广告更新成功');
                cancelEditing();
                fetchAdvertisements();
            } else {
                throw new Error(data.message || '广告更新失败');
            }
        } catch (err) {
            setMsgType('error');
            setMsg(err.message || '广告更新失败');
            console.error('更新广告错误:', err);
        }
    };

    // 显示确认弹窗
    const showConfirm = (action, message) => {
        setConfirmAction(() => action);
        setConfirmMessage(message);
        setShowConfirmModal(true);
    };

    // 确认操作
    const handleConfirm = async () => {
        if (confirmAction && typeof confirmAction === 'function') {
            await confirmAction();
        }
        setShowConfirmModal(false);
        setConfirmAction(null);
        setConfirmMessage('');
    };

    // 取消确认
    const handleCancelConfirm = () => {
        setShowConfirmModal(false);
        setConfirmAction(null);
        setConfirmMessage('');
    };

    const deleteAdvertisement = async (advertisementId) => {
        const ad = ads.find(a => a.id === advertisementId);
        const adName = ad?.info || `广告ID: ${advertisementId}`;
        showConfirm(async () => {
            try {
                const res = await fetch(`http://localhost:7001/advertisement/delete/${advertisementId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${token || ''}`
                    }
                });
                if (res.status === 401) {
                    throw new Error('登录已过期，请重新登录');
                }
                const data = await res.json();
                if (data.code === 200 || data.success) {
                    setMsgType('success');
                    setMsg('广告已删除');
                    setAds(prev => prev.filter(ad => ad.id !== advertisementId));
                    if (editingId === advertisementId) {
                        cancelEditing();
                    }
                } else {
                    throw new Error(data.message || '删除广告失败');
                }
            } catch (err) {
                setMsgType('error');
                setMsg(err.message || '删除广告失败');
                console.error('删除广告错误:', err);
            }
        }, `确定要删除广告"${adName}"吗？删除后无法恢复。`);
    };

    const toggleListed = async (advertisement) => {
        const action = !advertisement.isListed ? '上架' : '下架';
        const adName = advertisement.info || `广告ID: ${advertisement.id}`;
        showConfirm(async () => {
            try {
                const res = await fetch(`http://localhost:7001/advertisement/${advertisement.id}/listed`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token || ''}`
                    },
                    body: JSON.stringify({ isListed: !advertisement.isListed })
                });
                if (res.status === 401) {
                    throw new Error('登录已过期，请重新登录');
                }
                const data = await res.json();
                if (data.code === 200 || data.success) {
                    setAds(prev => prev.map(ad => ad.id === advertisement.id ? { ...ad, isListed: !advertisement.isListed } : ad));
                    setMsgType('success');
                    setMsg(!advertisement.isListed ? '广告已上架' : '广告已下架');
                } else {
                    throw new Error(data.message || '更新广告状态失败');
                }
            } catch (err) {
                setMsgType('error');
                setMsg(err.message || '更新广告状态失败');
                console.error('更新广告状态错误:', err);
            }
        }, `确定要${action}广告"${adName}"吗？`);
    };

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
                    <p style={{ color: '#666', marginBottom: '24px' }}>只有管理员可以访问广告管理功能。</p>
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

    return (
        <>
            <TopMessage message={msg} type={msgType} onClose={() => setMsg('')} />
            <div className="fullscreen-gradient-bg" style={{ padding: '20px', paddingTop: '80px', height: 'auto', overflow: 'auto' }}>
                <div style={{
                    maxWidth: '960px',
                    margin: '0 auto 80px auto',
                    background: 'white',
                    borderRadius: '12px',
                    padding: '32px',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.1)'
                }}>
                    <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <button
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
                        <button
                            onClick={() => navigate('/createadvertisement')}
                            style={{
                                padding: '8px 18px',
                                borderRadius: '6px',
                                border: 'none',
                                background: 'linear-gradient(135deg, #722ed1, #9254de)',
                                color: 'white',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: 500,
                                boxShadow: '0 6px 16px rgba(114, 46, 209, 0.25)'
                            }}
                        >
                            新建广告
                        </button>
                    </div>

                    <h1 style={{ textAlign: 'center', marginBottom: '24px', color: '#692748' }}>广告管理</h1>

                    {loading ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>加载中...</div>
                    ) : error ? (
                        <div style={{ color: '#ff4d4f', textAlign: 'center', padding: '20px' }}>{error}</div>
                    ) : ads.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>暂无广告内容</div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            {ads.map(ad => (
                                <div key={ad.id} style={{
                                    border: '1px solid #f0f0f0',
                                    borderRadius: '12px',
                                    padding: '20px',
                                    boxShadow: '0 6px 20px rgba(0,0,0,0.06)'
                                }}>
                                    <div style={{ display: 'flex', flexDirection: 'row', gap: '20px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                                        <div style={{ width: '200px', height: '120px', borderRadius: '10px', overflow: 'hidden', background: '#f5f5f5' }}>
                                            <img
                                                src={coverPreview && editingId === ad.id
                                                    ? coverPreview
                                                    : `http://localhost:7001/${ad.cover}`}
                                                alt={ad.info}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            />
                                        </div>
                                        <div style={{ flex: 1, minWidth: '220px' }}>
                                            <div style={{ marginBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                <span style={{ fontSize: '16px', fontWeight: 600, color: '#333' }}>广告ID：{ad.id}</span>
                                                {ad.isListed ? (
                                                    <span style={{
                                                        padding: '2px 8px',
                                                        borderRadius: '12px',
                                                        background: 'rgba(82, 196, 26, 0.1)',
                                                        color: '#52c41a',
                                                        fontSize: '13px'
                                                    }}>已上架</span>
                                                ) : (
                                                    <span style={{
                                                        padding: '2px 8px',
                                                        borderRadius: '12px',
                                                        background: 'rgba(250, 173, 20, 0.1)',
                                                        color: '#faad14',
                                                        fontSize: '13px'
                                                    }}>未上架</span>
                                                )}
                                            </div>
                                            <div style={{ marginBottom: '8px', color: '#666' }}>
                                                关联系列：{ad.seriesName || ad.seriesId}
                                            </div>
                                            <div style={{ color: '#444', lineHeight: 1.6 }}>{ad.info}</div>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            <button
                                                onClick={() => startEditing(ad)}
                                                style={{
                                                    padding: '6px 14px',
                                                    borderRadius: '6px',
                                                    border: '1px solid #722ed1',
                                                    background: 'white',
                                                    color: '#722ed1',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                编辑
                                            </button>
                                            <button
                                                onClick={() => toggleListed(ad)}
                                                style={{
                                                    padding: '6px 14px',
                                                    borderRadius: '6px',
                                                    border: '1px solid',
                                                    borderColor: ad.isListed ? '#fa8c16' : '#52c41a',
                                                    background: 'white',
                                                    color: ad.isListed ? '#fa8c16' : '#52c41a',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                {ad.isListed ? '下架' : '上架'}
                                            </button>
                                            <button
                                                onClick={() => deleteAdvertisement(ad.id)}
                                                style={{
                                                    padding: '6px 14px',
                                                    borderRadius: '6px',
                                                    border: '1px solid #ff4d4f',
                                                    background: 'white',
                                                    color: '#ff4d4f',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                删除
                                            </button>
                                        </div>
                                    </div>
                                    {editingId === ad.id && (
                                        <div style={{ marginTop: '20px', borderTop: '1px solid #f0f0f0', paddingTop: '20px' }}>
                                            <h3 style={{ marginBottom: '16px', color: '#692748', fontSize: '18px' }}>编辑广告</h3>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                                <div className="form-group">
                                                    <label>关联系列ID *</label>
                                                    <input
                                                        type="number"
                                                        className="input-field"
                                                        placeholder="请输入系列ID"
                                                        value={editForm.seriesId}
                                                        onChange={(e) => setEditForm(prev => ({ ...prev, seriesId: e.target.value }))}
                                                    />
                                                </div>
                                                <div className="form-group">
                                                    <label>广告封面</label>
                                                    <div
                                                        className="upload-image-box"
                                                        style={{ width: '240px', height: '140px' }}
                                                        onClick={() => fileInputRef.current?.click()}
                                                    >
                                                        {coverPreview ? (
                                                            <img src={coverPreview} alt="预览封面" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        ) : (
                                                            <span className="upload-plus">+</span>
                                                        )}
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            ref={fileInputRef}
                                                            onChange={handleCoverChange}
                                                            style={{ display: 'none' }}
                                                        />
                                                    </div>
                                                    <div style={{ color: '#999', fontSize: '12px', marginTop: '4px' }}>若不上传则保留原封面</div>
                                                </div>
                                                <div className="form-group">
                                                    <label>广告信息 *</label>
                                                    <textarea
                                                        className="input-field"
                                                        value={editForm.info}
                                                        onChange={(e) => setEditForm(prev => ({ ...prev, info: e.target.value }))}
                                                        rows="4"
                                                        style={{ resize: 'vertical' }}
                                                    />
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                                                    <button
                                                        onClick={cancelEditing}
                                                        style={{
                                                            padding: '8px 20px',
                                                            borderRadius: '6px',
                                                            border: '1px solid #d9d9d9',
                                                            background: 'white',
                                                            color: '#666',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        取消
                                                    </button>
                                                    <button
                                                        onClick={submitEdit}
                                                        style={{
                                                            padding: '8px 24px',
                                                            borderRadius: '6px',
                                                            border: 'none',
                                                            background: 'linear-gradient(135deg, #1890ff, #40a9ff)',
                                                            color: 'white',
                                                            cursor: 'pointer',
                                                            fontWeight: 600,
                                                            boxShadow: '0 6px 16px rgba(24, 144, 255, 0.25)'
                                                        }}
                                                    >
                                                        保存修改
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* 确认弹窗 */}
            {showConfirmModal && (
                <div className="confirm-modal-overlay" onClick={handleCancelConfirm}>
                    <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
                        <h3 className="confirm-modal-title">确认操作</h3>
                        <p className="confirm-modal-message">{confirmMessage}</p>
                        <div className="confirm-modal-actions">
                            <button className="confirm-modal-btn confirm-modal-yes" onClick={handleConfirm}>确认</button>
                            <button className="confirm-modal-btn confirm-modal-no" onClick={handleCancelConfirm}>取消</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ManageAdvertisements;

